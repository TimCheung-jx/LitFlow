/* ============================================================================
   LitFlow 交互逻辑 v2 — 含 UCPR r 1.11 算期引擎、期限推算、时间轴、核查层
   ========================================================================== */
const state = { jur:"nsw", flow:"litigation", role:"plaintiff", selectedNode:null, subStack:[],
                filingDate:null, serviceDate:null };
const $ = s => document.querySelector(s);

/* ---------- 算期引擎（按法域适配） ----------
   NSW: UCPR r 1.11（起算日不计、≤5天排除休息日、末日顺延）
   SG : ROC 2021 O.3 r.2（≤6天排除非开庭日、末日顺延）
   起算日不计入为两法域共同规则。 */
function reckoning(){ return (typeof RECKONING!=="undefined" && RECKONING[state.jur]) || {shortMax:5,holidays:[],rule:""}; }
function holidaySet(){ return new Set(reckoning().holidays||[]); }
function iso(d){ return d.toISOString().slice(0,10); }
function isClosed(d,hol){ const g=d.getUTCDay(); return g===0||g===6||hol.has(iso(d)); }
function addDays(date, n){ const d=new Date(date); d.setUTCDate(d.getUTCDate()+n); return d; }
function rollForward(d,hol){ let x=new Date(d); while(isClosed(x,hol)) x=addDays(x,1); return x; }

function computeDeadline(startISO, days){
  const cfg=reckoning(), hol=holidaySet();
  const start = new Date(startISO+"T00:00:00Z");
  let due;
  if(days<=cfg.shortMax){
    let count=0, cur=new Date(start);
    while(count<days){ cur=addDays(cur,1); if(!isClosed(cur,hol)) count++; }
    due=cur;
  } else {
    due = rollForward(addDays(start, days), hol);
  }
  const today = new Date(new Date().toISOString().slice(0,10)+"T00:00:00Z");
  const daysLeft = Math.round((due-today)/86400000);
  let status = daysLeft<0?"over" : daysLeft<=7?"soon":"ok";
  return { dueISO:iso(due), daysLeft, status };
}
function fmtDate(isoStr){
  const d=new Date(isoStr+"T00:00:00Z");
  const wd=["日","一","二","三","四","五","六"][d.getUTCDay()];
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth()+1).padStart(2,"0")}-${String(d.getUTCDate()).padStart(2,"0")} 周${wd}`;
}
function anchorFor(from){ return from==="filing"?state.filingDate : from==="service"?state.serviceDate : null; }

/* 自某锚点日期至今经过的月数（近似，按天/30.44） */
function monthsSince(isoStr){
  if(!isoStr) return null;
  const start=new Date(isoStr+"T00:00:00Z");
  const today=new Date(new Date().toISOString().slice(0,10)+"T00:00:00Z");
  return (today-start)/86400000/30.44;
}

/* 计算一个 deadline 对象的展示数据 */
function resolveDeadline(dl){
  if(dl.days===null || dl.from==="order"){
    return { computable:false, ...dl };
  }
  const anchor = anchorFor(dl.from);
  if(!anchor) return { computable:true, pending:true, ...dl };
  const r = computeDeadline(anchor, dl.days);
  return { computable:true, pending:false, ...dl, ...r };
}

/* ---------- 取节点视角内容 ---------- */
function nodePanel(node, role){
  if(node.shared) return node.shared;
  if(node.roles) return node.roles[role];
  return null;
}
/* 取节点首个可计算期限的状态（给画布节点角标用） */
function nodeDueBadge(node){
  const p = nodePanel(node, state.role);
  if(!p || !p.deadlines || !p.deadlines.length) return null;
  for(const dl of p.deadlines){
    const r = resolveDeadline(dl);
    if(r.computable && !r.pending) return r;
  }
  // 有期限但未输入锚点日期
  const first = p.deadlines.find(d=>d.days!==null && d.from!=="order");
  if(first) return { pending:true };
  return { computable:false };
}

/* ---------- 左栏 ---------- */
function renderJur(){
  const box=$("#jurList"); box.innerHTML="";
  Object.entries(JURISDICTIONS).forEach(([code,j])=>{
    const b=document.createElement("button");
    b.className="jur"+(code===state.jur?" on":"");
    b.innerHTML=`${j.name}<span class="sys">${j.system}</span><span class="dot ${j.status}"></span>`;
    b.onclick=()=>{ state.jur=code; state.flow=firstFlow(code); state.subStack=[]; state.selectedNode=null; renderAll(); };
    box.appendChild(b);
  });
}
function firstFlow(code){ const fl=JURISDICTIONS[code].flows; return FLOW_ORDER.find(f=>fl[f])||Object.keys(fl)[0]||null; }
const FLOW_LABELS={litigation:"民事诉讼主流程",service:"送达流程",discovery:"证据开示流程",interim:"保全 / 临时措施"};
function renderFlow(){
  const box=$("#flowList"); box.innerHTML="";
  const flows=JURISDICTIONS[state.jur].flows;
  FLOW_ORDER.forEach(code=>{
    const f=flows[code], b=document.createElement("button");
    b.className="flowbtn"+(code===state.flow?" on":"");
    if(!f){ b.disabled=true; b.textContent=FLOW_LABELS[code]; }
    else{ b.textContent=f.label; b.onclick=()=>{ state.flow=code; state.subStack=[]; state.selectedNode=null; renderAll(); }; }
    box.appendChild(b);
  });
}
function renderMeta(){
  const j=JURISDICTIONS[state.jur];
  $("#topMeta").innerHTML=`<b>${j.court}</b><br>${j.system} · ${j.status==="full"?"已填充":"占位待填充"}`;
}

/* ---------- 时间轴 ---------- */
function renderTimeline(flow){
  const marks=[];
  flow.nodes.forEach(node=>{
    const p=nodePanel(node,state.role);
    if(!p||!p.deadlines) return;
    p.deadlines.forEach(dl=>{
      const r=resolveDeadline(dl);
      if(r.computable && !r.pending) marks.push({node:node.title, label:dl.label, rule:dl.rule, ...r});
    });
  });
  const anchorLbl = state.serviceDate?`送达日 ${state.serviceDate}`:state.filingDate?`立案日 ${state.filingDate}`:"";
  if(!marks.length){
    return `<div class="timeline"><div class="timeline-h"><span>关键期限 · 到期清单</span></div>
      <div class="tl-empty">输入左侧"立案日"或"送达日"后，此处按紧迫度列出本流程所有可计算的法定期限（到期日 · 剩余天数）</div></div>`;
  }
  // 按到期日升序（最紧迫在前）
  marks.sort((a,b)=>a.dueISO<b.dueISO?-1:1);
  const cards=marks.map(m=>{
    const tag = m.daysLeft<0?`已逾期 ${-m.daysLeft} 天`:m.daysLeft===0?`今天到期`:`剩 ${m.daysLeft} 天`;
    return `<div class="tl-card ${m.status}">
      <div class="tl-card-top"><span class="tl-card-dot"></span><span class="tl-card-label">${m.label}</span></div>
      <div class="tl-card-due">${fmtDate(m.dueISO)}</div>
      <div class="tl-card-foot"><span class="tl-card-tag">${tag}</span><span class="tl-card-rule">${m.rule||""}</span></div>
    </div>`;
  }).join("");
  return `<div class="timeline"><div class="timeline-h"><span>关键期限 · 到期清单（按紧迫度排序）</span><span class="anchor">${anchorLbl}</span></div>
    <div class="tl-cards">${cards}</div></div>`;
}

/* ---------- 全案进度沙盘（泳道式） ---------- */
function renderSandbox(flow){
  const sb=CASE_SANDBOX[state.jur];
  if(!sb) return "";
  const maxM=sb.totalHi;
  const anchorDate = sb.basis==="filing" ? state.filingDate : state.serviceDate;
  const anchorName = sb.basis==="filing" ? "立案" : "送达";
  const elapsed = anchorDate ? monthsSince(anchorDate) : null;
  const colors=["sb-blue","sb-teal","sb-teal2","sb-purple","sb-purple2"];

  // 每个阶段一条泳道（水平条），纵向排列避免重叠
  const lanes=sb.stages.map((s,i)=>{
    const left=(s.fromMonth/maxM)*100, width=((s.toMonth-s.fromMonth)/maxM)*100;
    const cls=colors[i]||"sb-teal";
    // 标签放在条内（够宽）或条右侧（太窄）
    const labelInside = width>=18;
    return `<div class="sb-lane">
      <div class="sb-lane-name">${s.label}</div>
      <div class="sb-lane-track">
        <div class="sb-bar ${cls}" style="left:${left}%;width:${width}%">
          ${labelInside?`<span class="sb-bar-lbl">第 ${s.fromMonth}–${s.toMonth} 月</span>`:""}
        </div>
        ${!labelInside?`<span class="sb-bar-lbl-out" style="left:calc(${left+width}% + 6px)">第 ${s.fromMonth}–${s.toMonth} 月</span>`:""}
      </div>
    </div>`;
  }).join("");

  // 月份刻度轴
  const ticks=[];
  for(let m=0;m<=maxM;m+=3){ ticks.push(`<span class="sb-tick" style="left:${(m/maxM)*100}%">${m}月</span>`); }

  // 今天指针（贯穿所有泳道）+ 预警
  let nowLine="", warn="";
  if(elapsed!==null){
    const pct=Math.min((elapsed/maxM)*100,100);
    nowLine=`<div class="sb-nowline" style="left:${pct}%"><span class="sb-nowline-lbl">今天 · 第 ${elapsed.toFixed(1)} 月</span></div>`;
    const expected = sb.stages.filter(s=>elapsed>=s.fromMonth).pop();
    if(elapsed>maxM){
      warn=`<div class="sb-warn over">已超过一审判决的现实区间上限（约 ${sb.totalHi} 个月）。若仍未判决，应要求律师书面说明延误原因与补救计划。</div>`;
    } else if(expected){
      warn=`<div class="sb-warn">按实务惯例，${anchorName}后第 ${elapsed.toFixed(1)} 月通常应已进入或完成「${expected.label}」阶段。请对照律师报告核对实际进度；若明显滞后，要求其说明原因。</div>`;
    }
  }

  return `<div class="sandbox">
    <div class="sb-head"><span>全案进度沙盘 · 到一审判决约 ${sb.totalLo}–${sb.totalHi} 个月</span>
      <span class="sb-sub">实务惯例 · 非法定 · 阶段可并行</span></div>
    <div class="sb-lanes">${nowLine}${lanes}</div>
    <div class="sb-axis">${ticks.join("")}</div>
    ${warn}
    <div class="sb-note">${sb.note}</div>
  </div>`;
}

/* ---------- 中栏 ---------- */
function renderCanvas(){
  const c=$("#canvas"); c.innerHTML="";
  const j=JURISDICTIONS[state.jur];
  if(j.status==="stub"||!j.flows[state.flow]){
    c.innerHTML=`<div class="canvas-head"><h1>${j.name}</h1></div>
      <div class="stub-msg"><div class="badge">占位 · 待填充</div>
      <p><b>${j.name}</b> 的流程结构已就位，内容尚未填充。</p>
      <p style="margin-top:10px;font-size:12.5px;color:var(--ink3)">${j.note||""}</p>
      <p style="margin-top:14px;font-size:12.5px">按既定路线，此法域内容将以 <b>AI 生成草稿 + 当地律师审核固化</b> 模式填入，结构与 NSW 样板一致。</p></div>`;
    return;
  }
  const flow=j.flows[state.flow];
  const inSub=state.subStack.length>0;
  let crumb=inSub?`${j.flows[state.subStack[0].flow].label} › `:"";
  const head=document.createElement("div");
  head.innerHTML=`${inSub?'<button class="back" id="backBtn">← 返回主流程</button>':''}
    <div class="canvas-head"><h1>${flow.label}</h1><span class="crumb">${crumb}${j.name}</span></div>
    <div class="canvas-sub">${j.note||""}</div>`;
  c.appendChild(head);
  if(inSub) $("#backBtn").onclick=()=>{ const s=state.subStack.pop(); state.flow=s.flow; state.selectedNode=null; renderAll(); };

  // 时间轴
  const tl=document.createElement("div"); tl.innerHTML=renderTimeline(flow); c.appendChild(tl.firstElementChild);

  // 全案进度沙盘（主流程 litigation + 满内容法域显示）
  if(state.flow==="litigation" && typeof CASE_SANDBOX!=="undefined" && CASE_SANDBOX[state.jur]){
    const sb=document.createElement("div"); sb.innerHTML=renderSandbox(flow);
    if(sb.firstElementChild) c.appendChild(sb.firstElementChild);
  }

  // 节点
  let lastPhase=null, group=null;
  flow.nodes.forEach((node,idx)=>{
    if(node.phase!==lastPhase){
      group=document.createElement("div"); group.className="phase-group";
      group.innerHTML=`<div class="phase-label">${node.phase}</div>`;
      const w=document.createElement("div"); w.className="nodes"; group.appendChild(w);
      c.appendChild(group); lastPhase=node.phase;
    }
    const wrap=group.querySelector(".nodes");
    const color=PHASE_COLORS[node.phase]||"c-gray";
    const ncCls="nc-"+color.replace("c-","");
    const badge=nodeDueBadge(node);
    let badgeHtml="";
    if(badge){
      if(badge.pending) badgeHtml=`<span class="due na">输入日期算期</span>`;
      else if(badge.computable===false) badgeHtml="";
      else{
        const txt = badge.daysLeft<0?`逾期${-badge.daysLeft}天`:`剩${badge.daysLeft}天`;
        badgeHtml=`<span class="due ${badge.status}">${txt}</span>`;
      }
    }
    const el=document.createElement("div");
    el.className="node "+ncCls+(state.selectedNode===node.id?" sel":"");
    el.innerHTML=`<div class="nt">${node.title}</div><div class="ns">${node.subtitle||""}</div>
      ${badgeHtml}
      ${node.sub?`<span class="sub-tag">▸ 含子流程：${j.flows[node.sub].label} · 点击下钻</span>`:""}`;
    el.onclick=()=>selectNode(node.id);
    if(node.sub){
      const tag=el.querySelector(".sub-tag");
      tag.onclick=(e)=>{ e.stopPropagation(); state.subStack.push({flow:state.flow}); state.flow=node.sub; state.selectedNode=null; renderAll(); };
    }
    wrap.appendChild(el);
    if(idx<flow.nodes.length-1 && flow.nodes[idx+1].phase===node.phase){
      const conn=document.createElement("div"); conn.className="flow-conn";
      conn.innerHTML=`<svg width="12" height="14"><line x1="6" y1="0" x2="6" y2="10" stroke="var(--line)" stroke-width="1.5"/><path d="M3 8L6 12L9 8" fill="none" stroke="var(--line)" stroke-width="1.5"/></svg>`;
      wrap.appendChild(conn);
    }
  });
}

/* ---------- 选中 → 右栏 ---------- */
function selectNode(id){ state.selectedNode=id; renderCanvas(); renderInspector(); }

function renderInspector(){
  const insp=$("#inspector");
  const j=JURISDICTIONS[state.jur];
  const flow=j.flows[state.flow];
  if(!flow||!state.selectedNode){
    insp.innerHTML=`<div class="insp-empty"><svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M9 12h6M9 16h6M9 8h6M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/></svg><div>点击任一流程节点<br>查看文件清单、可计算期限、完成标准、异常信号、回问清单、法条出处与总部决策提醒</div></div>`;
    return;
  }
  const node=flow.nodes.find(n=>n.id===state.selectedNode);
  const p=nodePanel(node,state.role);
  const roleLabel=node.shared?"双视角通用":(state.role==="plaintiff"?"原告 / 申索方视角":"被告 / 应诉方视角");

  const sec=(cls,ico,title,items)=> items&&items.length?`
    <div class="sect s-${cls}"><div class="sect-h"><span class="ico ${cls}">${ico}</span>${title}</div>
    <ul>${items.map(i=>`<li>${i}</li>`).join("")}</ul></div>`:"";

  // 期限计算区
  let dlHtml="";
  if(p.deadlines&&p.deadlines.length){
    dlHtml=`<div class="sect"><div class="sect-h"><span class="ico deadline">⏱</span>期限计算</div>`;
    p.deadlines.forEach(dl=>{
      const r=resolveDeadline(dl);
      let pill, body;
      if(!r.computable){
        pill=`<span class="dl-pill na">依命令/个案</span>`;
        body=`<div class="dl-meta">${dl.basis}<br>依据：<b>${dl.rule}</b></div>`;
      } else if(r.pending){
        const need = dl.from==="filing"?"立案日":"送达日";
        pill=`<span class="dl-pill na">待输入${need}</span>`;
        body=`<div class="dl-meta">${dl.basis}<br>依据：<b>${dl.rule}</b></div>`;
      } else {
        const txt = r.daysLeft<0?`已逾期 ${-r.daysLeft} 天`:`剩余 ${r.daysLeft} 天`;
        pill=`<span class="dl-pill ${r.status}">${txt}</span>`;
        body=`<div class="dl-meta">到期：<b>${fmtDate(r.dueISO)}</b><br>${dl.basis} · 依据 <b>${dl.rule}</b></div>`;
      }
      dlHtml+=`<div class="dl-item"><div class="dl-top"><span class="dl-label">${dl.label}</span>${pill}</div>${body}</div>`;
    });
    dlHtml+=`</div>`;
  }

  // 典型耗时区
  let durHtml="";
  if(node.duration){
    const d=node.duration;
    durHtml=`<div class="sect"><div class="sect-h"><span class="ico dur">⧗</span>典型耗时（实务惯例）</div>
      <div class="dl-item"><div class="dl-top"><span class="dl-label">本阶段通常耗时</span>
        <span class="dl-pill dur-pill">${d.lo}–${d.hi} ${d.unit}</span></div>
        <div class="dl-meta">${d.note}<br>累计参照：<b>${d.cum}</b></div></div>
      <div class="dur-disc">区间为${JURISDICTIONS[state.jur].name.replace(/^.*· /,"")}商事实务惯例，<b>非法定期限</b>，仅供判断律师报告进度是否合理。</div></div>`;
  }

  insp.innerHTML=`
    <div class="insp-head"><div class="ik">${flow.label} · ${node.phase}</div>
      <h2>${node.title}</h2><span class="role-badge">${roleLabel}</span></div>
    <div class="insp-body">
      ${sec("docs","📄","所需法律文件清单",p.docs)}
      ${dlHtml}
      ${durHtml}
      ${sec("done","✓","完成标准（合格判断）",p.done)}
      ${sec("flags","⚠","异常信号（报告中要警觉）",p.flags)}
      ${sec("ask","?","回问清单（可直接质问律师）",p.ask)}
      ${sec("risks","▣","常见风险点 / 易遗漏",p.risks)}
      ${sec("source","§","依据法条 / 规则出处",p.source)}
      ${sec("hq","◆","需总部确认 / 决策事项",p.hq)}
    </div>
    <div class="disclaimer"><b>核查提示：</b>本工具用于对照外国律师报告、识别遗漏与异常，<b>不构成法律意见</b>。期限按 ${reckoning().rule||"当地规则"} 推算（含末日顺延），仍以法院实际认定为准；投入正式核查前须经当地执业律师复核。</div>`;
}

/* ---------- 视角 & 日期输入 ---------- */
$("#roleTog").querySelectorAll("button").forEach(b=>{
  b.onclick=()=>{ state.role=b.dataset.r;
    $("#roleTog").querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b));
    renderCanvas(); renderInspector(); };
});
$("#filingDate").onchange=e=>{ state.filingDate=e.target.value||null; renderCanvas(); renderInspector(); };
$("#serviceDate").onchange=e=>{ state.serviceDate=e.target.value||null; renderCanvas(); renderInspector(); };

function renderAll(){ renderJur(); renderFlow(); renderMeta(); renderCanvas(); renderInspector(); }
renderAll();
