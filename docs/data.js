/* ============================================================================
   LitFlow — 跨国诉讼程序核查工作台  数据层 v2（含核查层 + 可计算期限）
   ----------------------------------------------------------------------------
   节点 panel 字段（每视角）：
     docs    所需法律文件清单
     limits  法定/惯例期限（文字描述）
     deadlines 结构化期限 [{label, days, from, basis, rule}] —— 供计算器推算到期日
               from: 'service'(送达日) | 'filing'(立案日) | 'order'(命令日，无法自动算，仅标注)
     risks   常见风险点/律师易遗漏
     done    完成标准（律师做到什么才算合格）   ← 核查层
     flags   异常信号（报告中出现什么要警觉）   ← 核查层
     ask     回问清单（可直接质问律师的问题）   ← 核查层
     source  依据法条/规则出处
     hq      需总部确认/决策事项
   ========================================================================== */

const JURISDICTIONS = {

  nsw: {
    name: "澳大利亚 · 新南威尔士州",
    system: "普通法（对抗制）",
    court: "新南威尔士州最高法院（Supreme Court of NSW）— 商事/衡平庭",
    status: "full",
    note: "依据《2005年统一民事诉讼规则》(UCPR) 及《2005年民事诉讼法》(CPA)，截至 2026 年 1 月。投入正式核查前仍需当地律师复核。",
    flows: {

      litigation: {
        label: "民事诉讼主流程",
        nodes: [
          {
            id:"n1", phase:"起诉阶段", duration:{lo:1,hi:6,unit:"周",note:"起诉/应诉准备：起草诉状或评估应诉。境内送达通常1–3周；境外送达另见送达子流程，可达数月。",cum:"起点"}, title:"起诉 / 应诉准备", subtitle:"诉状提交与送达", sub:"service",
            roles:{
              plaintiff:{
                docs:["诉状 Statement of Claim（UCPR Form 3A，律师代理）","申索陈述附核实誓章 Affidavit Verifying","法院立案费缴纳凭证","（如法人）董事授权代表誓章 UCPR r 7.2"],
                limits:["诉状立案后有效送达期：6 个月（UCPR r 6.2(4)(a)）","诉因须在时效内起诉（合同一般 6 年）"],
                deadlines:[{label:"诉状送达有效期届满",days:182,from:"filing",basis:"自立案日起6个月",rule:"UCPR r 6.2(4)(a)"}],
                risks:["诉因事实未充分列明，易被申请剔除（strike out）","法人原告须有董事同列为原告","管辖与适当法院地未先行确认"],
                done:["诉状已盖法院印章并取得案号","已附核实誓章（最高法院要求）","已确认被告准确法律名称与可送达地址","诉因各要素均有事实支撑、可经得起 strike out 申请"],
                flags:["律师称'已起诉'却未提供盖章诉状副本与案号","对诉因时效问题含糊其辞或避而不谈","未说明送达计划与目标完成时间","对法人原告董事同列要求只字未提"],
                ask:["请提供盖章诉状与案号，立案日期是哪天？","送达有效期 6 个月的截止日是哪天，当前送达进度？","诉因是否有 strike out 风险，依据是什么？","是否需要我方提供董事授权誓章？"],
                source:["UCPR r 6.2（起诉方式）","UCPR Form 3A（诉状）","UCPR r 6.2(4)(a)（6个月有效期）","Limitation Act 1969 (NSW)"],
                hq:["确认起诉的商业目标与可执行性（被告资产所在地）","核准诉讼预算与律师费上限","确认是否同时寻求临时保全"]
              },
              defendant:{
                docs:["收到的诉状 Statement of Claim 原件（核对法院印章）","送达情况记录（送达日 = 答辩期起算点）","内部事实与证据初步盘点清单"],
                limits:["收到诉状后 28 天内须提交答辩（UCPR r 14.3 / r 6.10）","逾期未答辩，原告可径行申请缺席判决"],
                deadlines:[{label:"答辩提交期限",days:28,from:"service",basis:"自送达日起28天",rule:"UCPR r 14.3"}],
                risks:["误以为收到即可拖延——28 天是硬期限，逾期有缺席判决风险","境外送达是否程序合法（关系到可否申请撤销）","未在答辩期内一并提出管辖异议则可能视为接受管辖"],
                done:["已准确记录送达日期与方式（决定所有后续期限）","已核对诉状是否盖章、是否在 6 个月有效期内送达","已在 28 天内完成答辩或提出管辖异议/撤销申请","若境外送达，已核查送达是否符合海牙公约/Part 11 程序"],
                flags:["律师未第一时间确认准确送达日期","对 28 天答辩期限轻描淡写或建议'先观望'","未评估境外送达瑕疵这一潜在抗辩点","临近期限才告知，留给决策的时间被压缩"],
                ask:["确切送达日期是哪天？答辩期最后一天是哪天？","本次送达程序是否合法（尤其境外送达）？有无撤销空间？","若应诉，答辩主张是什么？若不应诉，缺席判决后果？","是否应同时提出管辖异议或变更审理地？"],
                source:["UCPR r 14.3（答辩期28天）","UCPR r 6.10（出庭时间）","UCPR Part 16（缺席判决）"],
                hq:["立即确认收到诉状的准确日期（决定所有后续期限）","决策应诉 vs 和解 vs 管辖异议的总体策略","核准当地律师委任与费用"]
              }
            }
          },
          {
            id:"n2", phase:"答辩阶段", duration:{lo:4,hi:8,unit:"周",note:"答辩/争点形成：被告28天答辩，加可能的修改、反诉往返。",cum:"送达后约1–2个月"}, title:"答辩 / 反诉", subtitle:"争点形成",
            roles:{
              plaintiff:{
                docs:["收到的答辩状 Defence","（如有反诉）对反诉的答辩 Defence to Cross-Claim","（可选）对答辩的回辩 Reply"],
                limits:["原告无需许可修改诉状一次：立案后 28 天内（UCPR r 19.1(1)）","被告修改答辩：原告修改诉状后 14 天内（r 19.1(2)）"],
                deadlines:[{label:"无许可修改诉状期限",days:28,from:"filing",basis:"自立案日起28天",rule:"UCPR r 19.1(1)"}],
                risks:["答辩中的自认（admission）未及时利用","对方提出反诉时遗漏单独答辩，可能被反诉缺席判决"],
                done:["已收到并分析被告答辩，标出其自认事项","已评估反诉（如有）的风险与应对","若需修改诉状，已在 28 天无许可窗口内或已申请许可"],
                flags:["律师未指出对方答辩中可利用的自认","收到反诉却未提示我方需单独答辩及其期限","对答辩揭示的新风险敞口缺乏评估"],
                ask:["对方答辩里有哪些对我方有利的自认？","是否需要回辩（Reply）？如有反诉，我方答辩期限是哪天？","是否应申请部分争点的简易判决？"],
                source:["UCPR r 19.1（修改诉状/答辩）","UCPR Part 9（反诉）"],
                hq:["评估对方答辩与反诉揭示的风险敞口","决定是否申请简易判决（summary judgment）"]
              },
              defendant:{
                docs:["答辩状 Defence（UCPR Form 7B）","（如有）反诉状 Cross-Claim","（如换法院）变更审理地动议 Form 20 + 誓章 Form 40，须与答辩同时、28 天内提交"],
                limits:["答辩：送达后 28 天内（UCPR r 14.3）","变更审理地申请：送达后 28 天内","反诉一般应与答辩同时提交，逾期需法院许可"],
                deadlines:[{label:"答辩提交期限",days:28,from:"service",basis:"自送达日起28天",rule:"UCPR r 14.3"},{label:"变更审理地申请期限",days:28,from:"service",basis:"自送达日起28天",rule:"UCPR Part 8"}],
                risks:["答辩须逐项回应，未明确否认的事实可能视为承认","反诉时效独立计算，勿遗漏","仅提反诉不提答辩，原诉仍可缺席判决"],
                done:["答辩已逐项回应诉状每段指控（明确承认/否认/不知）","已在 28 天内提交并取得法院回执","若有反诉，已与答辩一并提交或已申请许可","若申请变更审理地，已附 Form 20+40 并同期提交"],
                flags:["答辩对部分指控未明确否认（可能被视为承认）","反诉与答辩未同期、也未说明许可安排","律师未确认答辩是否已被法院接收","逾期风险未被主动预警"],
                ask:["答辩是否对每一项指控都明确回应？有无被默认承认的风险？","答辩是否已被法院接收？回执在哪？","是否提起反诉？为何（不）提？","是否申请变更到更便利的法院地？"],
                source:["UCPR r 14.3（答辩期）","UCPR Form 7B（答辩状）","UCPR Part 8（审理地）","UCPR Part 9（反诉）"],
                hq:["核准答辩主张与抗辩理由的法律立场","决定是否提起反诉及其商业意义","确认是否申请变更至更便利的法院地"]
              }
            }
          },
          {
            id:"n3", phase:"证据阶段", duration:{lo:2,hi:6,unit:"月",note:"证据开示：须申请法院命令、界定类别、制作清单与查阅。文件量大或电子开示会显著拉长。",cum:"送达后约3–8个月"}, title:"证据开示 / 披露", subtitle:"Discovery（须经法院命令）", sub:"discovery",
            shared:{
              docs:["申请开示的动议 Notice of Motion + 支持誓章（指明文件类别）","文件清单 List of Documents（UCPR r 21.3）","支持文件清单的誓章与证明 UCPR r 21.4"],
              limits:["法院典型命令：自命令日起 28 天内提交核实文件清单（UCPR r 21.3 实务）","衡平庭：原则上在交换证据之后才开示（Practice Note SC Eq 11）"],
              deadlines:[{label:"提交文件清单（典型命令）",days:28,from:"order",basis:"自法院开示命令日起28天",rule:"UCPR r 21.3（实务）"}],
              risks:["NSW 不能仅凭通知要求对方开示——必须有法院命令（r 21.2）","开示范围限于'文件类别'，须精准界定，过宽会被驳回","已开示文件未经许可不得用于本案以外用途（r 21.7）","对第三方持有的关键文件可单独申请"],
              done:["开示范围已界定为明确'文件类别'并获法院命令","己方文件清单经核实誓章支持、按期提交","特免权（privilege）文件已单独列明并妥善主张","已审查对方清单是否完整、有无遗漏明显应有文件"],
              flags:["律师以'已发通知要求开示'描述——NSW 无自动开示，须法院命令","开示范围表述宽泛（如'所有相关文件'）而非具体类别","对特免权主张一笔带过，未说明依据","未对对方清单的完整性提出质疑"],
              ask:["开示是否已取得法院命令？范围如何界定的？","我方哪些文件被纳入？特免权如何主张？","对方清单是否完整？有无明显应有却缺失的文件？","清单提交期限是哪天（命令日 + 28 天）？"],
              source:["UCPR Part 21","UCPR r 21.2（须经法院命令）","UCPR r 21.3（文件类别）","Practice Note SC Eq 11","CPA ss 56–57"],
              hq:["评估己方文件开示的暴露风险与特免权主张","核准电子开示（e-discovery）的范围与成本","决定是否对对方申请进一步/非当事人开示"]
            }
          },
          {
            id:"n4", phase:"证据阶段", duration:{lo:2,hi:5,unit:"月",note:"证人/专家证据交换：按法院时间表，专家报告往返耗时。",cum:"送达后约6–12个月"}, title:"证人证据交换", subtitle:"誓章 / 证人陈述",
            shared:{
              docs:["证人陈述 / 誓章 Witness Statements / Affidavits","专家报告 Expert Reports（须符合专家证人守则 UCPR Sch 7）","证据清单"],
              limits:["按法院案件管理命令的时间表交换（依个案 directions）","专家须遵守 UCPR r 31.23 及附表 7 守则"],
              deadlines:[{label:"证据交换（依法院时间表）",days:null,from:"order",basis:"由案件管理命令个案确定",rule:"UCPR Part 31 / directions"}],
              risks:["专家报告未附行为守则声明，可能不被采纳","证人陈述超出争点范围或含传闻","交换时间表逾期影响审理日期"],
              done:["证人陈述已签署、聚焦争点、避免传闻","专家报告已附 UCPR Sch 7 守则声明","已按法院时间表交换并留存送达证明","对方证据已审阅并标出可质疑处"],
              flags:["专家报告缺少守则声明（可能整体不被采纳）","证人陈述大量超出争点或充斥传闻","律师未说明交换时间表及是否按期完成","未对对方专家资质或方法提出评估"],
              ask:["我方专家报告是否符合 Sch 7 守则？声明在哪？","证据交换时间表是什么？是否按期完成？","对方证据有哪些可质疑/排除的点？","是否需要回应性专家报告？"],
              source:["UCPR Part 31","UCPR r 31.4","UCPR Sch 7（专家守则）","Evidence Act 1995 (NSW)"],
              hq:["核准关键证人与专家的选任","评估专家意见对案件的影响","确认证据预算"]
            }
          },
          {
            id:"n5", phase:"审前阶段", duration:{lo:1,hi:3,unit:"月",note:"审前会议/调解：案件管理指令与一次调解窗口。",cum:"送达后约9–14个月"}, title:"审前会议 / 调解", subtitle:"案件管理与 ADR",
            shared:{
              docs:["案件管理清单 / 审前陈述","（如调解）调解简报 Position Paper","和解要约（Calderbank / UCPR Part 20 Offer of Compromise）"],
              limits:["法院可命令强制调解（CPA s 26）","和解要约的费用后果按 UCPR Part 20 计算"],
              deadlines:[{label:"和解要约接受期（典型 ≥28天）",days:28,from:"order",basis:"以要约载明期限为准，常≥28天",rule:"UCPR Part 20 Div 4"}],
              risks:["拒绝合理和解要约可能导致不利的赔偿性费用后果（indemnity costs）","未充分准备调解浪费机会成本"],
              done:["已评估并向总部报告和解区间与最佳替代方案（BATNA）","和解要约的费用杠杆已被纳入策略","调解已充分准备、出席人具备授权","审前会议法院指令已知悉并遵守"],
              flags:["律师未分析对方和解要约的费用后果（indemnity costs 风险）","建议拒绝要约却未量化败诉时的费用敞口","调解前未提供清晰的和解区间与依据"],
              ask:["对方要约若拒绝，败诉时的 indemnity costs 风险多大？","我方是否应发出 Offer of Compromise 制造费用杠杆？","调解的现实和解区间是多少？依据？","审前会议法院下了哪些指令？"],
              source:["CPA Part 4（ADR / s 26）","UCPR Part 20 Div 4（和解要约）","CPA ss 56–60"],
              hq:["核准和解授权额度与谈判底线","决定调解策略与出席人选","评估和解要约的费用风险"]
            }
          },
          {
            id:"n6", phase:"审判阶段", duration:{lo:3,hi:9,unit:"月",note:"庭审/判决：等待排期到开庭，再到判决作出。商事庭排期与判决保留时间差异大。",cum:"送达后约12–24个月"}, title:"庭审 / 判决", subtitle:"Hearing & Judgment",
            shared:{
              docs:["审判文件册 Court Book / Tender Bundle","开庭陈词与书面提交 Written Submissions","判决后：判决书 Judgment / 命令 Orders"],
              limits:["判决后命令的遵守期限依判决内容","（如需）损害赔偿评估按 UCPR Part 30"],
              deadlines:[{label:"判决后行动窗口（上诉28天起算）",days:null,from:"order",basis:"判决作出日触发上诉/执行时限",rule:"UCPR Part 51 / Part 39"}],
              risks:["文件册编纂遗漏关键证据","书面提交未涵盖全部争点","判决后未及时考虑执行或上诉时限"],
              done:["审判文件册完整、索引清晰、含全部关键证据","书面提交覆盖每一争点并附权威依据","已就庭审结果向总部作书面汇报","判决送达后已即时启动上诉/执行时限评估"],
              flags:["庭审后律师汇报笼统，未逐争点说明胜负与理由","对判决后 28 天上诉窗口未主动提示","执行或上诉的下一步建议缺失或拖延"],
              ask:["逐争点看，判决结果如何？理由是什么？","上诉窗口（判决后28天）的最后一天是哪天？","建议上诉还是执行？成本与胜算？","判决款项/利息的具体数额与计付方式？"],
              source:["UCPR Part 29","UCPR Part 30","UCPR Part 36"],
              hq:["庭审策略与出庭安排的最终核准","判决结果的商业影响评估","判决后立即决定执行或上诉"]
            }
          },
          {
            id:"n7", phase:"判决后", duration:{lo:1,hi:12,unit:"月",note:"上诉/执行：上诉28天内提起，上诉审理另需数月至一年余；执行视方式与是否跨境。",cum:"判决后，跨境执行更久"}, title:"上诉 / 执行", subtitle:"Appeal / Enforcement",
            roles:{
              plaintiff:{
                docs:["（胜诉执行）执行令状 Writ / Garnishee / 查封令","（如上诉）上诉通知 Notice of Appeal","判决债务利息计算"],
                limits:["向上诉法院上诉：判决后 28 天内提交上诉通知（UCPR Part 51）","执行方式时效依具体令状"],
                deadlines:[{label:"上诉通知提交期限",days:28,from:"order",basis:"自判决作出日起28天",rule:"UCPR Part 51"}],
                risks:["跨境执行需在被告资产所在国承认与执行外国判决","上诉须先取得许可（leave）于部分情形"],
                done:["已在 28 天内决定是否上诉并（如需）提交上诉通知","胜诉后已选定执行方式并启动","跨境执行已评估目标国承认与执行的可行性","判决利息已准确计算并纳入追偿"],
                flags:["律师未主动提示 28 天上诉窗口","胜诉后执行行动迟缓、未说明方式选择","跨境执行只字未提资产所在国的承认问题"],
                ask:["是否上诉？28 天窗口的最后一天是哪天？","执行采用哪种方式？被告资产在哪？","若跨境执行，目标国是否承认 NSW 判决？流程多长？","判决利息累计到今天是多少？"],
                source:["UCPR Part 51","UCPR Part 39","Foreign Judgments Act"],
                hq:["决定是否上诉（成本/胜算/商业影响）","核准跨境执行策略与当地代理","评估判决债务回收可行性"]
              },
              defendant:{
                docs:["（如败诉上诉）上诉通知 + 上诉许可申请（如需）","（如申请搁置执行）暂缓执行动议 Stay","判决款项支付安排"],
                limits:["上诉通知：判决后 28 天内（UCPR Part 51）","申请暂缓执行宜在上诉同时尽快提出"],
                deadlines:[{label:"上诉通知提交期限",days:28,from:"order",basis:"自判决作出日起28天",rule:"UCPR Part 51"}],
                risks:["上诉不自动暂缓执行，需单独申请 stay","逾期上诉需申请延期且未必获准","未及时支付可能触发额外执行成本与利息"],
                done:["已在 28 天内决定是否上诉","若上诉，已同时申请暂缓执行（stay）","若不上诉，已安排判决款项支付或担保","已评估上诉胜算与成本效益并报总部"],
                flags:["律师未提示上诉不自动暂缓执行、需单独申请 stay","对 28 天上诉窗口预警不足","未给出支付 vs 上诉的成本效益对比"],
                ask:["是否上诉？28 天最后一天是哪天？是否需许可？","是否已申请暂缓执行（stay）？否则会被立即执行吗？","上诉胜算与总成本评估？","若支付，金额与时间安排？"],
                source:["UCPR Part 51","UCPR r 51.44（暂缓执行）"],
                hq:["决定是否上诉及申请暂缓执行","核准判决款项支付或担保安排","评估上诉的成本效益"]
              }
            }
          }
        ]
      },

      service: {
        label: "送达流程（含跨国 · 海牙公约）",
        nodes: [
          {
            id:"s1", phase:"境内送达", title:"境内个人送达", subtitle:"Personal Service",
            shared:{
              docs:["原始程序文书 Originating Process（诉状/传票）","送达誓章 Affidavit of Service"],
              limits:["诉状自立案起 6 个月有效（UCPR r 6.2(4)(a)）","送达日为答辩 28 天期限起算点"],
              deadlines:[{label:"诉状送达有效期届满",days:182,from:"filing",basis:"自立案日起6个月",rule:"UCPR r 6.2(4)(a)"}],
              risks:["对法人/商号送达地点须符合 UCPR r 10.9–10.22","送达瑕疵将动摇后续全部程序"],
              done:["已按 r 10.9–10.22 对正确主体、正确地点完成送达","已制作并保存送达誓章（载明日期、方式、对象）","送达在诉状 6 个月有效期内完成"],
              flags:["律师称'已送达'但无送达誓章佐证","对法人送达地点是否合规未说明","送达日期记录模糊（影响答辩期起算）"],
              ask:["送达誓章在哪？送达日期、方式、对象分别是什么？","对法人/商号的送达地点是否符合 r 10.9–10.22？","送达是否在诉状 6 个月有效期内完成？"],
              source:["UCPR Part 10","UCPR r 10.20（邮寄送达）"],
              hq:["确认被告（含关联实体）的准确送达地址","评估送达难度对时间表的影响"]
            }
          },
          {
            id:"s2", phase:"跨国送达", title:"境外送达 — 是否需许可", subtitle:"Service Outside Australia",
            shared:{
              docs:["须与文书一并送达的'境外送达通知' Form 161（UCPR r 11.7，强制）","（如需许可）许可申请动议 + 誓章"],
              limits:["Schedule 6 列明情形无需许可即可境外送达（UCPR r 11.4(1)）","其他情形须先取得法院许可（UCPR r 11.5）"],
              deadlines:[{label:"境外送达通常耗时（数月，依目标国）",days:null,from:"order",basis:"经中央机关转递，因国而异",rule:"UCPR Part 11 / 11A"}],
              risks:["Part 11 仅适用于最高法院——区法院涉外案件须转最高法院","Form 161 漏送将致送达无效","误判'无需许可'情形会导致送达被撤销"],
              done:["已判定是否属 Schedule 6 无需许可情形（如需则已取得许可）","Form 161 已随文书一并送达","已确认案件在最高法院审理（Part 11 适用前提）"],
              flags:["律师未提及 Form 161 这一强制通知","对'是否需要法院许可'判断含糊","在区法院却主张走 Part 11 境外送达（程序错误）"],
              ask:["本次境外送达是否需要法院许可？依据 Schedule 6 哪一项？","Form 161 是否已随文书送达？","案件是否在最高法院（Part 11 仅最高法院适用）？"],
              source:["UCPR Part 11","UCPR r 11.4 / Schedule 6","UCPR r 11.7 / Form 161","UCPR r 11.1（仅最高法院）"],
              hq:["确认被告所在国及是否海牙公约缔约国","评估境外送达对整体时间表的延迟（常需数月）"]
            }
          },
          {
            id:"s3", phase:"跨国送达", title:"海牙公约途径送达", subtitle:"Hague Convention",
            shared:{
              docs:["海牙公约送达请求书 Form 91","待送达文书及（如非英文）译本与译本副本（UCPR r 11.14）","送达证明请求（可选，r 11A.4(4)(d)）"],
              limits:["经各国中央机关转递，耗时因国而异（常数月）","海牙公约 1965 于 2010-11-01 对澳生效"],
              deadlines:[{label:"公约送达耗时（数月）",days:null,from:"order",basis:"经目标国中央机关转递",rule:"UCPR Part 11A"}],
              risks:["部分国家对邮寄/私人送达有保留（如中国不接受 FedEx 送达）","译本要求不符将被退回","Part 11A 与其他规则冲突时 11A 优先（r 11A.2）"],
              done:["Form 91 请求书已按 r 11A.4 备齐随附文件","已按目标国要求提供合规译本","已确认目标国接受的送达方式（避开其保留的方式）"],
              flags:["律师未确认目标国对送达方式的保留（如中国禁邮寄）","译本要求未核实，存在被退回风险","对公约送达的实际耗时预期过于乐观"],
              ask:["目标国对海牙送达有哪些保留/特殊要求？","译本是否符合目标国要求？","预计送达完成需要多久？是否考虑替代送达提速？"],
              source:["UCPR Part 11A","UCPR r 11A.4","UCPR r 11.14","Hague Service Convention 1965"],
              hq:["确认目标国对送达方式的具体保留/要求","核准译本制作与公约送达的时间与成本预算","评估是否改用替代送达以提速"]
            }
          }
        ]
      },

      discovery: {
        label: "证据开示流程（Discovery）",
        nodes: [
          {
            id:"d1", phase:"申请", title:"开示动议", subtitle:"须经法院命令",
            shared:{
              docs:["开示动议 Notice of Motion","支持誓章（载明依据事实并指明文件类别）"],
              limits:["原则上在结案陈词后下令","衡平庭：原则上在交换证据后（Practice Note SC Eq 11）"],
              deadlines:[{label:"开示申请时点（结案陈词后）",days:null,from:"order",basis:"依案件管理阶段确定",rule:"UCPR r 21.2 / SC Eq 11"}],
              risks:["NSW 无自动开示——必须申请法院命令（r 21.2）","文件类别界定过宽会被驳回"],
              done:["开示申请已界定为具体'文件类别'而非笼统全部","已选择恰当时点申请（结案陈词后/衡平庭交换证据后）","支持誓章已载明依据事实"],
              flags:["律师以'已要求对方开示'描述（NSW 须法院命令）","申请范围笼统，易被驳回","时点不当（如衡平庭过早申请）"],
              ask:["开示申请是否已获法院命令？范围如何界定？","申请时点是否符合 SC Eq 11（衡平庭）？","支持誓章载明了哪些依据？"],
              source:["UCPR r 21.2","Practice Note SC Eq 11","CPA ss 56–57"],
              hq:["决定开示范围与对己方的暴露风险","核准 e-discovery 成本"]
            }
          },
          {
            id:"d2", phase:"履行", title:"文件清单与查阅", subtitle:"List & Inspection",
            shared:{
              docs:["核实的文件清单 List of Documents（r 21.3）","支持清单的誓章与证明（r 21.4）","特免权文件主张清单"],
              limits:["典型：法院命令日起 28 天内提交清单（r 21.3 实务）"],
              deadlines:[{label:"提交文件清单",days:28,from:"order",basis:"自开示命令日起28天",rule:"UCPR r 21.3（实务）"}],
              risks:["特免权主张不当将丧失保护","事后发现的文件须补充开示（r 21.6）","开示文件挪作他用违反 r 21.7"],
              done:["文件清单经核实誓章支持并按期提交","特免权文件单独列明、主张依据清晰","已建立后续发现文件的补充开示机制","已审查对方清单完整性"],
              flags:["特免权主张笼统、未逐份说明依据","未提及补充开示义务","对方清单明显遗漏却未质疑"],
              ask:["清单是否按期（命令日+28天）提交？","特免权如何逐份主张的？有无丧失保护风险？","对方清单是否完整？"],
              source:["UCPR r 21.3","UCPR r 21.4","UCPR r 21.6","UCPR r 21.7"],
              hq:["核准特免权主张范围","确认敏感商业文件的处理方式"]
            }
          }
        ]
      },

      interim: {
        label: "保全 / 临时措施流程",
        nodes: [
          {
            id:"i1", phase:"紧急", title:"起诉前紧急命令", subtitle:"Urgent Pre-action Order",
            shared:{
              docs:["紧急动议 + 支持誓章","损害赔偿承诺 Usual Undertaking as to Damages（r 25.8）"],
              limits:["起诉前紧急情形可先行申请（r 25.2），随后须尽快正式起诉"],
              deadlines:[{label:"紧急命令后须尽快正式起诉",days:null,from:"order",basis:"由法院在命令中指定",rule:"UCPR r 25.2"}],
              risks:["须提供损害赔偿承诺，若保全错误须赔偿对方损失","单方申请须充分坦诚披露（full and frank disclosure），隐瞒将致命"],
              done:["紧急动议附充分支持誓章与损害赔偿承诺","单方申请已做到充分坦诚披露（含不利事实）","已按命令在指定期限内正式起诉"],
              flags:["律师未提示损害赔偿承诺的财务敞口","单方申请未充分披露不利事实（事后可被撤销）","对'随后正式起诉'的期限要求未跟进"],
              ask:["损害赔偿承诺意味着我方多大潜在赔偿风险？","单方申请是否做到 full and frank disclosure？遗漏会怎样？","紧急命令后正式起诉的期限是哪天？"],
              source:["UCPR r 25.2","UCPR r 25.8"],
              hq:["评估保全错误的赔偿风险敞口","核准损害赔偿承诺的财务担保"]
            }
          },
          {
            id:"i2", phase:"财产", title:"冻结令 / 搜查令", subtitle:"Freezing / Search Order",
            shared:{
              docs:["冻结令申请（Mareva）+ 誓章（r 25.11）","搜查令申请（Anton Piller）+ 誓章（r 25.19）","（如境外资产）境外冻结令申请 r 25.16"],
              limits:["单方紧急可获临时令，回庭日须双方到场复议","搜查令须符合 r 25.20 严格条件"],
              deadlines:[{label:"临时令回庭复议日（return date）",days:null,from:"order",basis:"由法院在临时令中指定（通常数日内）",rule:"UCPR r 25.11 / 25.19"}],
              risks:["冻结令门槛高：须证明资产转移/消散的真实风险","搜查令须有独立监督律师执行，程序极严","境外资产冻结涉及当地承认与执行问题"],
              done:["已具备资产转移/消散真实风险的证据","冻结令/搜查令申请符合 r 25.11/25.19/25.20 要件","搜查令已安排独立监督律师","已就回庭日复议做好准备"],
              flags:["律师对冻结令的高门槛轻描淡写（易被驳回或反索赔）","搜查令未提及独立监督律师（程序硬性要求）","境外资产冻结未评估当地执行可行性"],
              ask:["冻结令的'资产消散风险'有何具体证据支撑？","搜查令是否安排了独立监督律师？","回庭复议日是哪天？需要准备什么？","若境外资产，当地能否承认执行该冻结令？"],
              source:["UCPR r 25.11","UCPR r 25.19","UCPR r 25.20","UCPR r 25.16"],
              hq:["确认被告资产分布与转移风险证据","核准冻结/搜查令的激进策略及其对关系的影响","评估境外资产保全的可行性与成本"]
            }
          }
        ]
      }
    }
  },

  ca:{
    name:"美国 · 加利福尼亚州",
    system:"普通法（州法院）",
    court:"加州高等法院（Superior Court of California）— 无限管辖民事",
    status:"full",
    note:"依据《加州民事诉讼法典》(CCP) 及《加州法院规则》(CRC)，截至 2026 年 1 月。加州 discovery 为强制性(无需法院命令)且规则繁复，RFA 漏答视为自认。期限多有邮寄(+5)/电子(+2)延展。投入正式核查前仍需加州执业律师复核。",
    flows:{

      litigation:{
        label:"民事诉讼主流程",
        nodes:[
          {
            id:"ca_n1", phase:"起诉阶段", title:"起诉 / 应诉准备", subtitle:"Complaint 与传票送达", sub:"service",
            duration:{lo:1,hi:6,unit:"周",note:"起诉/应诉准备。加州送达方式多样(personal即时/substituted邮寄后第10天/境外)。诉状须自立案起3年内完成送达(CCP 583.210)，但实务远早于此。",cum:"起点"},
            roles:{
              plaintiff:{
                docs:["诉状 Complaint（含各诉因 causes of action）","传票 Summons（Judicial Council Form SUM-100）","民事案件封面 Civil Case Cover Sheet（CM-010）","立案费缴纳凭证"],
                limits:["诉状须自立案起 3 年内送达（CCP 583.210，实务远早于此）","合同诉讼时效：书面合同 4 年 / 口头 2 年（CCP 337/339）","送达后须及时提交送达证明 Proof of Service（POS-010）"],
                deadlines:[{label:"诉状送达终极期限",days:1095,from:"filing",basis:"自立案起3年(CCP 583.210，实务应远早于此)",rule:"CCP 583.210"}],
                risks:["诉因须分别充分陈述，否则面临 demurrer（异议）或 motion to strike","加州无强制答辩前 meet and confer，但 demurrer 前须 meet and confer（CCP 430.41）","送达证明格式须用 Judicial Council 表格","时效计算错误将致命"],
                done:["诉状与传票已立案、取得案号","已确认被告准确法律名称与送达方式(境内/境外)","送达后已提交合规 Proof of Service","各诉因充分陈述、能经受 demurrer"],
                flags:["律师称已起诉却拿不出立案诉状与案号","对诉因是否经得起 demurrer/motion to strike 不评估","送达方式与完成时点(尤其 substituted/境外的'第10天'规则)未说明","对合同时效问题含糊"],
                ask:["请提供立案诉状与案号，立案日是哪天？","被告以何种方式送达？送达何时'视为完成'？","各诉因是否会面临 demurrer？依据？","本案时效是否已确认无虞？"],
                source:["CCP 425.10（诉状内容）","CCP 412.20（传票）","CCP 583.210（送达期限）","CCP 337/339（合同时效）"],
                hq:["确认起诉的商业目标与可执行性（被告资产所在地）","核准诉讼预算与律师费上限","确认是否同时申请 writ of attachment 或 TRO（见保全子流程）","若被告境外，确认送达策略与海牙公约路径"]
              },
              defendant:{
                docs:["收到的传票 Summons + 诉状 Complaint","送达情况记录（送达方式决定答辩起算与是否完成）","内部事实与证据初步盘点"],
                limits:["答辩/异议(Answer/Demurrer)：自送达完成起 30 天（CCP 412.20/430.40）","送达方式影响'完成日'：personal即时、substituted邮寄后第10天、境外邮寄回执第10天","逾期未答辩，原告可申请 default（缺席判决）"],
                deadlines:[{label:"答辩或异议期限(personal送达)",days:30,from:"service",basis:"自送达完成起30天(CCP 412.20)。substituted/境外送达起算点不同",rule:"CCP 412.20 / 430.40"}],
                risks:["30 天是日历日；末日逢周末/假日顺延(CCP 12a)","substituted/境外送达的'完成日'晚于交付日，易算错起算点","可选 Answer(答辩) vs Demurrer(法律异议) vs Motion to Strike，策略不同","错过期限触发 default，后果严重"],
                done:["已准确记录送达方式与'视为完成'日期(决定30天起算)","已在30天内提交 Answer 或 Demurrer/Motion to Strike","若提 Demurrer，已先按 CCP 430.41 meet and confer","已评估管辖与是否 removal 至联邦法院(如符合)"],
                flags:["律师未第一时间厘清送达方式与完成日","对30天期限轻描淡写或'再等等'","未考虑 Demurrer/removal 等程序性应对","临近期限才告知，压缩决策时间"],
                ask:["送达以何种方式完成？'视为完成'是哪天？答辩30天到期日是哪天？","应提交 Answer 还是 Demurrer？为什么？","是否可能/应当 removal 到联邦法院？","本次送达是否合法？有无 quash service 空间？"],
                source:["CCP 412.20（答辩30天）","CCP 430.40（demurrer期限）","CCP 430.41（demurrer前meet&confer）","CCP 12a（末日顺延）"],
                hq:["立即确认送达方式与准确完成日期（决定所有后续期限）","决策应诉 vs 和解 vs demurrer/removal 的总体策略","核准加州当地律师委任与费用"]
              }
            }
          },
          {
            id:"ca_n2", phase:"答辩阶段", title:"答辩 / 异议 / 交叉申诉", subtitle:"Answer / Demurrer / Cross-Complaint",
            duration:{lo:3,hi:10,unit:"周",note:"答辩与争点形成。Demurrer 需排期听证(常数周至数月)。交叉申诉(cross-complaint)若针对原告须与答辩同时或经许可。",cum:"送达后约1–3个月"},
            roles:{
              plaintiff:{
                docs:["收到的答辩状 Answer","（如有交叉申诉）对 Cross-Complaint 的答辩","（如对方 demurrer）反对 demurrer 的 opposition"],
                limits:["对交叉申诉的答辩：送达后 30 天","原告可在被告答辩前修改诉状一次（amend as of right，CCP 472）"],
                deadlines:[{label:"对交叉申诉的答辩期限",days:30,from:"service",basis:"自交叉申诉送达起30天(以送达日近似锚定)",rule:"CCP 432.10"}],
                risks:["对方 demurrer 获准可能给予 leave to amend，延长程序","答辩中的 affirmative defenses 须留意","交叉申诉可能引入新当事人"],
                done:["已分析答辩中的 affirmative defenses 与可利用自认","若被 demurrer，已评估修改 vs 抗辩","若有交叉申诉，已在30天内答辩"],
                flags:["律师未应对对方 demurrer 的时间表","对交叉申诉的答辩期限未提示","未评估答辩揭示的新风险"],
                ask:["对方答辩/抗辩有哪些要点？有无可利用自认？","若对方 demurrer，我方如何应对？时间表？","如有交叉申诉，我方答辩期限是哪天？"],
                source:["CCP 472（修改诉状）","CCP 432.10（答辩期）","CCP 430.10（demurrer 理由）"],
                hq:["评估答辩与交叉申诉揭示的风险敞口","决定是否提前申请 summary judgment","核准应对 demurrer 的策略"]
              },
              defendant:{
                docs:["答辩状 Answer（逐项 admit/deny + affirmative defenses）","（如选择）异议 Demurrer + meet&confer 声明","（如有反请求）交叉申诉 Cross-Complaint"],
                limits:["答辩/异议：送达完成起 30 天（CCP 412.20）","Demurrer 须先 meet and confer（CCP 430.41，至少听证前5天，可顺延30天）","强制性交叉申诉(同一交易)须与答辩同时提出，否则可能丧失"],
                deadlines:[{label:"答辩或异议期限(personal送达)",days:30,from:"service",basis:"自送达完成起30天(CCP 412.20)",rule:"CCP 412.20"}],
                risks:["未明确否认的指控可能视为自认","强制性交叉申诉遗漏，后续可能被禁反言","Demurrer 仅针对诉状法律缺陷，事实争议须用答辩","affirmative defenses 未及时主张可能放弃"],
                done:["答辩已逐项 admit/deny 并列明全部 affirmative defenses","已在30天内提交(或经延期协议)","若提 demurrer，已完成 meet and confer 并附声明","已识别并提出强制性交叉申诉"],
                flags:["答辩对部分指控未明确否认(自认风险)","遗漏 affirmative defenses 或强制性交叉申诉","demurrer 未先 meet and confer(程序瑕疵)","逾期风险未被主动预警"],
                ask:["答辩是否对每项指控明确回应、列全抗辩？","是否有应提的强制性交叉申诉？","若提 demurrer，meet and confer 是否完成？","答辩是否已被法院接收、在30天内？"],
                source:["CCP 431.30（答辩内容）","CCP 412.20（30天）","CCP 426.30（强制性交叉申诉）","CCP 430.41（meet&confer）"],
                hq:["核准答辩主张与抗辩理由","决定是否提交交叉申诉及其商业意义","确认是否提 demurrer/motion to strike"]
              }
            }
          },
          {
            id:"ca_n3", phase:"证据阶段", title:"证据开示（强制 · Discovery）", subtitle:"Interrogatories / RFP / RFA / Deposition", sub:"discovery",
            duration:{lo:3,hi:10,unit:"月",note:"加州 discovery 为强制性且无需法院命令，工具繁多(书面询问/文件请求/自认请求/证言)。回复30天(邮寄+5/电子+2)。是加州最耗时、最易出错的阶段。",cum:"送达后约3–10个月"},
            shared:{
              docs:["书面询问 Interrogatories（Form FI / Special SI，SI上限35条无声明）","文件请求 Requests for Production（RFP，无上限）","自认请求 Requests for Admission（RFA，上限35条）","证言通知 Deposition Notice / 传票 Subpoena","回复 Responses（须经核实 verification）"],
              limits:["回复期限：送达后 30 天（邮寄 +5 / 电子 +2 court days）","原告须待送达后 10 天方可发出书面 discovery；被告可随时","动议强制 Motion to Compel：收到不充分回复后 45 天（CCP 2030.300 等）","discovery 在审前 30 天关闭（CCP 2024.020）"],
              deadlines:[{label:"书面 discovery 回复期限(personal送达)",days:30,from:"order",basis:"自discovery送达起30天(邮寄+5/电子+2)；以discovery送达日为锚",rule:"CCP 2030.260/2031.260/2033.250"},{label:"动议强制期限(Motion to Compel)",days:45,from:"order",basis:"自收到不充分回复起45天",rule:"CCP 2030.300/2031.310"}],
              risks:["★RFA 漏答视为自认(deemed admitted，CCP 2033.280)——加州最致命陷阱","45 天动议强制期限错过则丧失权利(可书面协议延展)","回复未经核实(verification)等同未回复","Form Interrogatory 17.1 威力大(要求支持每项否认/抗辩的全部事实证人文件)","动议强制前须 meet and confer(CCP 2016.040)，部分法院须先 IDC(如洛杉矶 LR 3.10)"],
              done:["全部 discovery 回复在30天(+邮寄/电子延展)内、经核实送出","★RFA 已逐条回应，绝未漏答","对不充分回复，已在45天内 meet and confer 并(如需)动议强制","已善用 Form Interrogatory 17.1 锁定对方抗辩依据"],
              flags:["★律师未提示 RFA 漏答视为自认的致命后果","对45天动议强制窗口无预警","回复未核实(verification)却称'已回复'","以为 discovery 需法院命令(加州为强制性、自动进行)","对 meet and confer / IDC 前置程序不熟"],
              ask:["★所有 RFA 是否已逐条按期回应？有无视为自认风险？","各项 discovery 回复是否经核实、在30天(+延展)内送出？","对方回复不充分的，45天动议强制窗口是否在跟踪？","是否已用 Form Interrogatory 17.1 锁定对方抗辩？"],
              source:["CCP 2030（书面询问）","CCP 2031（文件请求）","CCP 2033.280（RFA视为自认）","CCP 2030.300（45天动议强制）","CCP 2024.020（审前30天关闭）","CCP 2016.040（meet&confer）"],
              hq:["评估己方 discovery 暴露风险与特免权(privilege/work product)","核准 e-discovery 范围与成本","决定是否对对方动议强制","★确认 RFA 回复已万无一失"]
            }
          },
          {
            id:"ca_n4", phase:"证据阶段", title:"专家证人交换", subtitle:"Expert Witness Disclosure",
            duration:{lo:1,hi:3,unit:"月",note:"专家证人交换。专家自成独立时间线、与审期挂钩：审前70天可索要、50天交换、专家证言审前15天完成。错过将丧失专家作证权。",cum:"审前约2–4个月(与审期挂钩)"},
            shared:{
              docs:["专家索要 Demand for Exchange（审前70天或定审后10天）","专家证人交换清单 + 专家声明（CCP 2034.260）","专家报告与依据材料"],
              limits:["索要专家：审前 70 天（CCP 2034.220）","交换专家：审前 50 天 或 索要后20天（CCP 2034.230）","补充交换：初次交换后 20 天（CCP 2034.280）","专家证言完成：初定审前 15 天（CCP 2024.030）"],
              deadlines:[{label:"专家交换(审前50天，依审期)",days:null,from:"order",basis:"以法院定的审判日为锚，倒推50天",rule:"CCP 2034.230"}],
              risks:["专家交换逾期将丧失提交专家证言的权利","专家须遵守声明要求与作证范围","专家证言须在审前15天完成","专家时间线独立于一般 discovery，须单独排期"],
              done:["已按审前70天发出/响应专家索要","专家清单与声明在审前50天(或索要后20天)交换","专家证言在审前15天前完成","专家依据材料齐备、声明合规"],
              flags:["律师未将专家时间线与审判日挂钩单独排期","错过专家索要/交换窗口(丧失专家)","专家声明不合规","审前15天证言完成期限被忽略"],
              ask:["专家索要/交换的具体日期是哪天(对照审判日)？","我方专家是否会按期交换、避免丧失？","对方专家有哪些可质疑点？","专家证言是否在审前15天前完成？"],
              source:["CCP 2034.220（70天索要）","CCP 2034.230（50天交换）","CCP 2034.280（补充）","CCP 2024.030（证言15天）"],
              hq:["核准专家选任与费用","评估专家意见对案件影响","确认专家时间线与审判日的衔接"]
            }
          },
          {
            id:"ca_n5", phase:"审前阶段", title:"案件管理会议 / 调解 / 简易判决", subtitle:"CMC / ADR / MSJ",
            duration:{lo:2,hi:6,unit:"月",note:"案件管理与审前动议。CMC 通常立案后约120-180天召开，会前30天须 meet and confer、15天交 CM-110。MSJ(简易判决)须审前111天提交。加州快审制度要求2年内开审。",cum:"送达后约6–14个月"},
            shared:{
              docs:["案件管理声明 Case Management Statement（CM-110，CMC前15天）","CMC 前 meet and confer 记录（CRC 3.724，会前30天）","（如 MSJ）简易判决/裁定动议 Motion for Summary Judgment/Adjudication","和解要约 CCP 998 Offer（影响费用与专家费转移）"],
              limits:["CMC 前 30 天须 meet and confer（CRC 3.724）","CM-110 须 CMC 前 15 天提交","MSJ 须审前 111 天提交、审前 30 天前听证（CCP 437c）","CCP 998 要约：审前 10 天前送达","加州快审：一般民事应 2 年内开审（CRC 3.714）"],
              deadlines:[{label:"MSJ提交期限(审前111天，依审期)",days:null,from:"order",basis:"以审判日为锚倒推111天(CCP 437c)",rule:"CCP 437c"}],
              risks:["错过 CMC 或迟交 CM-110 可被罚款($250-1000)甚至剔除诉状/驳回","CCP 998 要约被拒后结果更差，将承担对方专家费等加重费用","MSJ 时限严格(111天)，且其末日不享 CCP 12a 顺延","部分法院要求 IDC 前置于 discovery 动议"],
              done:["已在 CMC 前30天 meet and confer、15天交 CM-110","已评估并(如适合)发出 CCP 998 要约制造费用杠杆","若提 MSJ，已在审前111天提交","CMC 法院指令(含审判日、discovery 计划)已知悉遵守"],
              flags:["律师未提示 CMC/CM-110 的硬性期限与处罚","对 CCP 998 要约的费用杠杆未运用或未评估","MSJ 时限(111天)规划缺失","快审2年期限未纳入整体进度管理"],
              ask:["CMC 何时召开？meet and confer 与 CM-110 是否按期？","是否应发 CCP 998 要约？被拒的费用后果如何？","是否提 MSJ？审前111天的提交期限是哪天？","法院定的审判日是哪天？discovery 计划如何？"],
              source:["CRC 3.724（CMC meet&confer）","CRC 3.722（CM-110）","CCP 437c（MSJ/111天）","CCP 998（和解要约）","CRC 3.714（快审2年）"],
              hq:["核准和解授权额度与 998 要约策略","决定是否提 MSJ 及其成本效益","评估 CMC 审判日设置对整体时间表的影响"]
            }
          },
          {
            id:"ca_n6", phase:"审判阶段", title:"庭审 / 判决", subtitle:"Trial & Judgment",
            duration:{lo:2,hi:8,unit:"月",note:"庭审与判决。含审前会议(FSC)、动议 in limine、证人证物清单(审前约20天)、陪审团或法官审。判决后须送达 Notice of Entry of Judgment 触发上诉期。",cum:"送达后约12–24个月"},
            shared:{
              docs:["审前会议声明 / 证人证物清单（审前约20天，依地方规则）","动议 in limine（审前约5 court days）","审判简报 Trial Brief","判决后：判决 Judgment + 判决登记通知 Notice of Entry of Judgment"],
              limits:["证人证物清单：审前约 20 天（地方规则）","动议 in limine：审前约 5 court days（地方规则）","判决登记通知的送达触发上诉 60 天期限"],
              deadlines:[{label:"判决后行动窗口(上诉期触发)",days:null,from:"order",basis:"判决登记通知送达触发上诉60天",rule:"CRC 8.104"}],
              risks:["陪审团要求(jury demand)须在 CMC 或地方规则期限内提出并缴费，否则放弃","动议 in limine 准备不足影响证据采纳","判决后未及时考虑上诉(60天)或执行"],
              done:["证人证物清单、in limine、trial brief 按地方规则期限提交","jury demand 已及时提出并缴费","已就庭审结果向总部书面汇报","判决登记后即时启动上诉/执行时限评估"],
              flags:["庭审后律师汇报笼统、未逐争点说明","jury demand 是否及时未确认","对判决后60天上诉窗口未主动提示","执行或上诉建议缺失或拖延"],
              ask:["逐争点看，判决结果与理由是什么？","判决登记通知何时送达？上诉60天到期日是哪天？","建议上诉还是执行？成本与胜算？","判决款项、利息(加州判决利率10%)的具体数额？"],
              source:["CRC 3.670+（审前会议）","CCP 607a（庭审程序）","CRC 8.104（上诉期触发）","CCP 685.010（判决利息10%）"],
              hq:["庭审策略与出庭安排的最终核准","判决结果的商业影响评估","判决后立即决定执行或上诉"]
            }
          },
          {
            id:"ca_n7", phase:"判决后", title:"上诉 / 执行", subtitle:"Appeal / Enforcement",
            duration:{lo:2,hi:18,unit:"月",note:"上诉/执行。上诉60天(或无通知则180天)；上诉审本身常1-2年。执行工具多(abstract of judgment/wage garnishment/levy)，判决10年可续展。跨境执行另循当地承认。",cum:"判决后，上诉审/跨境执行更久"},
            roles:{
              plaintiff:{
                docs:["（胜诉执行）判决摘要 Abstract of Judgment / 扣押令 Writ of Execution","（如上诉）上诉通知 Notice of Appeal","判决利息计算(加州10%/年)"],
                limits:["上诉通知：判决登记通知送达后 60 天，或无送达则 180 天（CRC 8.104）","判决有效期 10 年，可续展（CCP 683.020）"],
                deadlines:[{label:"上诉通知提交期限",days:60,from:"order",basis:"自判决登记通知送达起60天(无通知则180天)",rule:"CRC 8.104"}],
                risks:["跨境执行需在被告资产所在国承认与执行加州判决","执行工具选择影响回收效率(garnishment/levy/lien)","判决10年须留意续展"],
                done:["已在60/180天内决定是否上诉","胜诉后已选定执行工具并启动(abstract/writ)","跨境执行已评估目标国承认可行性","判决利息(10%)已准确计算"],
                flags:["律师未主动提示上诉/执行时限","胜诉后执行迟缓、未说明工具选择","跨境执行未评估资产所在国承认问题"],
                ask:["是否上诉？60/180天窗口的最后一天是哪天？","执行采用哪种工具？被告资产在哪？","若跨境执行，目标国是否承认加州判决？","判决利息(10%)累计到今天是多少？"],
                source:["CRC 8.104（上诉期）","CCP 699（执行令状）","CCP 683.020（判决10年）","CCP 685.010（10%利息）"],
                hq:["决定是否上诉（成本/胜算/商业影响）","核准跨境执行策略与当地代理","评估判决债务回收可行性"]
              },
              defendant:{
                docs:["（如败诉上诉）上诉通知 Notice of Appeal","（如暂缓执行）保全债券 Supersedeas Bond / Undertaking","判决款项支付安排"],
                limits:["上诉通知：60 天 / 180 天（CRC 8.104）","暂缓执行通常须提供 undertaking/bond（CCP 917.1 等）"],
                deadlines:[{label:"上诉通知提交期限",days:60,from:"order",basis:"自判决登记通知送达起60天(无通知则180天)",rule:"CRC 8.104"}],
                risks:["金钱判决上诉不自动暂缓执行，须提供保全债券(常为判决额1.5倍)","逾期上诉不可恢复","未及时支付触发10%利息累积与执行成本"],
                done:["已在60/180天内决定是否上诉","若上诉且需暂缓，已安排 supersedeas bond","若不上诉，已安排判决款项支付","已评估上诉胜算与成本效益并报总部"],
                flags:["律师未提示金钱判决上诉需保全债券暂缓","对60天上诉窗口预警不足","未给出支付vs上诉(含债券成本)的对比"],
                ask:["是否上诉？60天到期日是哪天？","暂缓执行需多大金额的 supersedeas bond？","上诉胜算与总成本(含债券)评估？","若支付，金额(含10%利息)与时间安排？"],
                source:["CRC 8.104（上诉期）","CCP 917.1（暂缓执行债券）","CCP 685.010（10%利息）"],
                hq:["决定是否上诉及安排保全债券","核准判决款项支付或担保安排","评估上诉的成本效益"]
              }
            }
          }
        ]
      },

      service:{
        label:"送达流程（含跨国 · 海牙公约）",
        nodes:[
          {
            id:"ca_s1", phase:"境内送达", title:"境内送达 — 多种方式", subtitle:"Personal / Substituted / Mail",
            shared:{
              docs:["传票 Summons + 诉状 Complaint","送达证明 Proof of Service（Judicial Council Form POS-010）","（如 415.30 邮寄）回执确认书 Acknowledgment of Receipt"],
              limits:["personal(415.10)：交付即完成","substituted(415.20，留置+邮寄)：邮寄后第 10 天完成","mail+acknowledgment(415.30)：签回之日完成；20天不签回则责任转移","publication(415.50)：须法院命令"],
              deadlines:[{label:"诉状送达终极期限",days:1095,from:"filing",basis:"自立案起3年(CCP 583.210)",rule:"CCP 583.210"}],
              risks:["不同方式'视为完成日'不同，直接影响答辩30天起算","substituted 须先合理努力 personal 方可使用","对法人须按 CCP 416.10 送达代理人/高管","Proof of Service 须用 Judicial Council 表格"],
              done:["已按被告类型选择合法送达方式","已正确判定'视为完成'日(personal即时/substituted第10天)","已提交合规 Proof of Service(POS-010)","若 substituted，已先尽合理 personal 努力"],
              flags:["律师称已送达却无 Proof of Service","对'视为完成日'(影响答辩起算)说不清","substituted 未先尝试 personal","对法人送达对象是否合规未说明"],
              ask:["以何种方式送达？'视为完成'是哪天？","Proof of Service 是否已用 POS-010 提交？","对法人是否送达了正确的代理人/高管？","答辩30天据此从哪天起算？"],
              source:["CCP 415.10（personal）","CCP 415.20（substituted）","CCP 415.30（mail+ack）","CCP 416.10（法人送达）","CCP 417.10（送达证明）"],
              hq:["确认被告(含关联实体)准确送达地址与代理人","评估送达难度对答辩起算与时间表影响"]
            }
          },
          {
            id:"ca_s2", phase:"跨国送达", title:"境外送达", subtitle:"Service Outside US (CCP 415.40)",
            shared:{
              docs:["传票 + 诉状（如目标国要求附译本）","境外送达证明（须证明实际送达，签收回执等，CCP 417.20）"],
              limits:["境外邮寄(415.40)：first-class mail 要求回执，邮寄后第 10 天完成","境外送达不适用 CCP 1013 邮寄延展(CCP 413.20)","须受海牙公约约束(CCP 413.10(c))"],
              deadlines:[{label:"境外送达完成(邮寄回执第10天)",days:null,from:"order",basis:"415.40邮寄后第10天完成；公约途径另计",rule:"CCP 415.40"}],
              risks:["须符合海牙公约——目标国对邮寄送达有保留的(如中国)不能用 415.40 邮寄","境外送达证明须证明'实际送达'，标准更高","时区与跨境邮路使'第10天'规则适用复杂"],
              done:["已确认目标国是否海牙缔约国及其对送达方式的保留","已按合规途径(公约/415.40)送达","已取得证明实际送达的回执/证书","已注意境外不适用邮寄延展规则"],
              flags:["律师对目标国海牙保留(如中国禁邮寄)未核实","以国内 415.40 邮寄方式送达禁邮寄国家","境外送达证明不足以证明'实际送达'"],
              ask:["目标国是否海牙缔约国？对邮寄/直接送达有何保留？","采用何种合规途径送达？","境外送达证明是否足以证明实际送达？","预计境外送达耗时多久？"],
              source:["CCP 415.40（境外邮寄）","CCP 413.10(c)（海牙公约约束）","CCP 417.20（境外送达证明）","CCP 413.20（不适用邮寄延展）"],
              hq:["确认被告所在国及是否海牙公约缔约国","评估境外送达对整体时间表的延迟","核准译本与公约送达的时间与成本预算"]
            }
          },
          {
            id:"ca_s3", phase:"跨国送达", title:"海牙公约途径送达", subtitle:"Hague Convention Central Authority",
            shared:{
              docs:["海牙送达请求书 USM-94（Request for Service Abroad）","待送达文书及目标国要求的译本","送达证明(由目标国中央机关出具)"],
              limits:["经目标国中央机关转递，耗时因国而异(常数月)","须符合目标国对送达方式的保留与语言要求"],
              deadlines:[{label:"公约送达耗时(数月)",days:null,from:"order",basis:"经目标国中央机关转递",rule:"Hague Service Convention 1965"}],
              risks:["部分国家(如中国)只接受经中央机关的正式途径，禁邮寄/私人送达","译本不合规将被退回","公约送达耗时长，须尽早启动并纳入时间表"],
              done:["USM-94 请求书及随附文件、译本齐备","已确认目标国接受的送达方式(避开其保留)","已通过目标国中央机关启动并跟踪"],
              flags:["律师未确认目标国送达方式保留","译本要求未核实，存在退回风险","对公约送达耗时预期过于乐观"],
              ask:["目标国对海牙送达有哪些保留/语言要求？","USM-94 及译本是否齐备合规？","预计送达完成需多久？是否影响3年送达期限？"],
              source:["Hague Service Convention 1965","CCP 413.10(c)","USM-94（请求书）"],
              hq:["确认目标国对送达方式的具体保留/要求","核准译本制作与公约送达的时间与成本预算","评估送达耗时对快审2年期限的影响"]
            }
          }
        ]
      },

      discovery:{
        label:"证据开示流程（强制 Discovery）",
        nodes:[
          {
            id:"ca_d1", phase:"书面开示", title:"书面 Discovery", subtitle:"Interrogatories / RFP / RFA",
            shared:{
              docs:["书面询问 Form/Special Interrogatories","文件请求 RFP","自认请求 RFA","经核实的回复 Verified Responses"],
              limits:["回复：送达后 30 天（邮寄+5 / 电子+2 court days）","Special Interrogatories 上限35条(超出须声明)；RFA 上限35条","原告须待送达后10天方可发；被告随时可发"],
              deadlines:[{label:"书面 discovery 回复期限",days:30,from:"order",basis:"自discovery送达起30天(邮寄+5/电子+2)",rule:"CCP 2030.260/2031.260/2033.250"}],
              risks:["★RFA 漏答=视为自认(CCP 2033.280)，可被动议 deemed admitted","回复须核实(verification)，否则等同未回复","boilerplate 反对(objection)易被动议强制","Form Interrogatory 17.1 须认真应对"],
              done:["全部回复经核实、在30天(+延展)内送出","★RFA 逐条回应、绝无漏答","objection 有据、非 boilerplate","已善用/应对 Form Interrogatory 17.1"],
              flags:["★RFA 漏答风险未被提示","回复未核实却称已回复","以为 discovery 需法院命令(实为强制自动)"],
              ask:["★所有 RFA 是否逐条按期回应？","回复是否经核实、在30天(+延展)内？","对方 objection 是否需动议强制？"],
              source:["CCP 2030（询问）","CCP 2031（文件）","CCP 2033.280（RFA自认）"],
              hq:["评估己方开示暴露与特免权","★确认 RFA 万无一失","核准 e-discovery 成本"]
            }
          },
          {
            id:"ca_d2", phase:"证言/动议", title:"证言 / 动议强制", subtitle:"Deposition / Motion to Compel",
            shared:{
              docs:["证言通知 Deposition Notice / 非当事人 Subpoena","动议强制 Motion to Compel + meet&confer 声明","（部分法院）非正式开示会议 IDC 申请"],
              limits:["原告证言通知须待送达后20天；被告随时","动议强制：收到不充分回复后 45 天（CCP 2030.300 等）","discovery 审前 30 天关闭；动议审前 15 天前听证(CCP 2024.020)"],
              deadlines:[{label:"动议强制期限(45天)",days:45,from:"order",basis:"自收到不充分回复起45天",rule:"CCP 2030.300/2031.310"}],
              risks:["45天动议强制期限错过则丧失(可书面协议延展)","动议强制前须 meet and confer(CCP 2016.040)","洛杉矶等法院须先 IDC(LR 3.10)","证言须按 CCP 2025 程序通知"],
              done:["对不充分回复已在45天内 meet and confer 并动议","已满足 IDC 等地方前置程序","证言已按程序通知、不晚于 discovery 关闭","动议在审前15天前安排听证"],
              flags:["错过45天动议强制窗口","动议未先 meet and confer / IDC","证言安排晚于 discovery 关闭"],
              ask:["对方不充分回复的45天动议窗口是否在跟踪？","meet and confer / IDC 是否完成？","证言是否在 discovery 关闭前安排？"],
              source:["CCP 2025（证言）","CCP 2030.300（45天动议）","CCP 2016.040（meet&confer）","CCP 2024.020（关闭）"],
              hq:["决定是否对对方动议强制","核准证言与专家费用","确认 discovery 关闭时间表"]
            }
          }
        ]
      },

      interim:{
        label:"保全 / 临时措施流程",
        nodes:[
          {
            id:"ca_i1", phase:"紧急", title:"临时限制令 / 初步禁令", subtitle:"TRO / Preliminary Injunction",
            shared:{
              docs:["TRO 与初步禁令申请 + 支持声明(declaration)","损害担保 Undertaking(CCP 529)","（单方 TRO）说明紧急性与通知/不通知理由"],
              limits:["TRO 可单方(ex parte)紧急申请，随后排期初步禁令听证","加州单方申请通常须提前一天通知对方(CRC 3.1203)，除非确有正当理由免通知"],
              deadlines:[{label:"TRO后初步禁令听证(依命令)",days:null,from:"order",basis:"由法院在TRO中指定(通常约15-22天内)",rule:"CCP 527"}],
              risks:["须提供 undertaking，禁令错误须赔偿对方损失","单方申请须充分坦诚披露并尽量通知对方","TRO 时效短，须及时推进初步禁令"],
              done:["申请附充分声明与 undertaking","已按 CRC 3.1203 通知对方或说明免通知正当理由","已为初步禁令听证准备"],
              flags:["律师未提示 undertaking 的赔偿风险","单方申请未尽通知义务或未充分披露","对初步禁令听证时限未跟进"],
              ask:["undertaking 意味着我方多大潜在赔偿风险？","单方 TRO 是否尽到通知义务/充分披露？","初步禁令听证是哪天？需准备什么？"],
              source:["CCP 525-527（禁令）","CCP 529（undertaking）","CRC 3.1203（单方通知）"],
              hq:["评估禁令错误的赔偿风险敞口","核准 undertaking 的财务担保"]
            }
          },
          {
            id:"ca_i2", phase:"财产", title:"诉前资产扣押令", subtitle:"Writ of Attachment (商事合同)",
            shared:{
              docs:["扣押令申请 Application for Right to Attach Order + 支持声明","扣押担保 Undertaking(CCP 489.210)","（紧急）临时保护令 Temporary Protective Order 申请"],
              limits:["扣押令限于'基于合同的金钱债权、数额确定且≥$500'(CCP 483.010)","通常须经听证(noticed)；紧急可申请 ex parte 临时保护令(CCP 486)"],
              deadlines:[{label:"扣押听证 / TPO后续(依命令)",days:null,from:"order",basis:"由法院在命令中指定",rule:"CCP 484/486"}],
              risks:["扣押令仅适用于符合条件的商事合同债权——非合同之诉不可用","须提供 undertaking，错误扣押须赔偿","对个人被告的扣押限制更多","须证明债权的'表面有效性'(probable validity)"],
              done:["已确认债权符合 CCP 483.010 扣押条件(合同/确定/≥$500)","申请附充分声明证明债权表面有效性","已提供合规 undertaking","紧急时已申请 TPO 临时保护"],
              flags:["律师对非合同之诉错误主张扣押令","对扣押条件(数额确定、表面有效性)论证薄弱","未提示 undertaking 的赔偿风险","对个人被告扣押限制不了解"],
              ask:["本案债权是否符合扣押令条件(合同/数额确定/≥$500)？","债权'表面有效性'如何证明？","undertaking 的赔偿风险敞口多大？","是否需紧急 TPO 防止资产转移？"],
              source:["CCP 483.010（扣押条件）","CCP 484（扣押申请）","CCP 486（临时保护令）","CCP 489.210（undertaking）"],
              hq:["确认债权是否符合扣押令法定条件","核准扣押 undertaking 的财务担保","评估扣押对被告关系与资产保全的影响"]
            }
          }
        ]
      }
    }
  },
  ny:{
    name:"美国 · 纽约州",
    system:"普通法（州法院）",
    court:"纽约州最高法院 商事庭（Supreme Court, Commercial Division）",
    status:"full",
    note:"依据《纽约民事诉讼法与规则》(CPLR) 及《商事庭规则》(Commercial Division Rules, 22 NYCRR 202.70)，截至 2026 年 1 月。商事纠纷常分入商事庭，其 disclosure/e-discovery 规则更严。金钱之诉只能用 attachment 不能用 injunction。投入正式核查前仍需纽约执业律师复核。",
    flows:{

      litigation:{
        label:"民事诉讼主流程",
        nodes:[
          {
            id:"ny_n1", phase:"起诉阶段", title:"起诉 / 应诉准备", subtitle:"Summons & Complaint 与送达", sub:"service",
            duration:{lo:1,hi:5,unit:"周",note:"起诉/应诉准备。纽约立案即commence(filing起算时效)。送达须在立案后120天内完成(CPLR 306-b，远短于加州3年)。商事庭须送达后90天内提交RJI分案。",cum:"起点"},
            roles:{
              plaintiff:{
                docs:["传票 Summons + 诉状 Complaint（或 Summons with Notice）","（商事庭）公司披露声明 Corporate Disclosure（Comm'l Div Rule 35，首次提交时）","送达证明 Affidavit of Service","立案凭证（NYSCEF 电子立案）"],
                limits:["送达须自立案起 120 天内完成（CPLR 306-b）","商事庭分案：须自送达起 90 天内提交 RJI + Commercial Addendum（22 NYCRR 202.70）","合同时效：6 年（CPLR 213）"],
                deadlines:[{label:"送达完成期限",days:120,from:"filing",basis:"自立案起120天(CPLR 306-b)",rule:"CPLR 306-b"},{label:"商事庭分案RJI提交期限",days:90,from:"filing",basis:"自送达起90天(以立案近似锚定)",rule:"22 NYCRR 202.70(d)"}],
                risks:["120 天送达期限远短于加州，逾期须申请延长(good cause 或 interest of justice)","若用 Summons with Notice 起诉，被告 demand 后须20天内送达诉状","商事庭分案有金额门槛与案件类型要求，须确认符合","诉因须充分，否则面临 CPLR 3211 动议驳回"],
                done:["传票诉状已 NYSCEF 立案、取得 index number","送达在120天内完成、已提交 Affidavit of Service","若入商事庭，已在90天内提交 RJI + Addendum","各诉因充分、能经受 CPLR 3211(a) 动议"],
                flags:["律师称已起诉却拿不出立案凭证与 index number","对120天送达硬期限未主动跟踪","该入商事庭却未及时提交 RJI 分案","对诉因是否经得起 3211 动议不评估"],
                ask:["请提供立案凭证与 index number，立案日是哪天？","送达120天期限的截止日是哪天？进度如何？","本案是否符合商事庭分案条件？RJI 是否已提交？","各诉因是否会面临 CPLR 3211 动议驳回？"],
                source:["CPLR 304（立案 commence）","CPLR 306-b（120天送达）","CPLR 213（合同6年时效）","22 NYCRR 202.70（商事庭）"],
                hq:["确认起诉的商业目标与可执行性（被告资产所在地）","核准诉讼预算与律师费上限","确认是否同时申请 attachment（境外被告/外国公司，见保全子流程）","确认是否争取分入商事庭"]
              },
              defendant:{
                docs:["收到的传票 + 诉状（核对 NYSCEF 立案与 index number）","送达情况记录（送达方式决定20天/30天答辩期）","（商事庭）公司披露声明 Corporate Disclosure","内部事实与证据初步盘点"],
                limits:["答辩/出庭：州内 personal delivery 为送达后 20 天；其他方式(替代送达/境外等)为 30 天（CPLR 320/3012）","邮寄送达 +5 天（CPLR 2103）","CPLR 308(2)/(4) 替代送达：证明送达提交后第10天才完成，再起算30天","逾期未答辩，原告可申请 default judgment（CPLR 3215）"],
                deadlines:[{label:"答辩期限(州内personal送达)",days:20,from:"service",basis:"州内personal delivery送达后20天(CPLR 320)",rule:"CPLR 320 / 3012"},{label:"答辩期限(其他送达方式)",days:30,from:"service",basis:"替代送达/境外等30天(以送达日近似锚定)",rule:"CPLR 3012(c)"}],
                risks:["20天 vs 30天取决于送达方式，易判断错误","CPLR 308(2)/(4) 替代送达的'完成日'晚于交付日(证明提交后第10天)，起算点复杂","可选 Answer vs 预答辩动议 CPLR 3211(a)(管辖/时效/未陈述诉因等)","预答辩动议(3211)使答辩期延至动议裁定后10天(CPLR 3211(f))","未明确否认的指控视为自认(CPLR 3018)"],
                done:["已准确判定送达方式与答辩期(20或30天)及起算点","已在期限内提交 Answer 或 CPLR 3211 动议","若动议，已知悉答辩期延至裁定后10天","已评估管辖(长臂 CPLR 302)与时效抗辩"],
                flags:["律师未厘清送达方式对应20天还是30天","对替代送达'第10天完成'规则导致的起算点不清","未考虑 CPLR 3211 预答辩动议这一程序工具","临近期限才告知，压缩决策时间"],
                ask:["送达以何种方式完成？答辩期是20天还是30天？到期日是哪天？","是否应提 CPLR 3211 预答辩动议？基于什么理由？","本次送达是否合法？有无管辖或送达抗辩？","若提动议，答辩期如何顺延？"],
                source:["CPLR 320（出庭期）","CPLR 3012（答辩期）","CPLR 3211（预答辩动议）","CPLR 3211(f)（动议延展答辩）","CPLR 3215（缺席判决）"],
                hq:["立即确认送达方式与准确完成日期（决定答辩期）","决策应诉 vs 和解 vs 3211 动议的总体策略","核准纽约当地律师委任与费用"]
              }
            }
          },
          {
            id:"ny_n2", phase:"答辩阶段", title:"答辩 / 反诉 / 预答辩动议", subtitle:"Answer / Counterclaim / CPLR 3211",
            duration:{lo:3,hi:12,unit:"周",note:"答辩与争点形成。预答辩动议(3211)需排期听证，常数月。答辩可含反诉(counterclaim)与对共同被告的交叉请求(cross-claim)。",cum:"送达后约1–3个月"},
            roles:{
              plaintiff:{
                docs:["收到的答辩状 Answer（含 affirmative defenses / counterclaims）","（如对方 counterclaim）对反诉的 Reply（20天内）","（如对方 3211 动议）反对动议的 opposition"],
                limits:["对反诉的 Reply：送达后 20 天（CPLR 3011/3012）","修改诉状(amend as of right)：送达后20天内，或对方答辩后20天内（CPLR 3025(a)）"],
                deadlines:[{label:"对反诉Reply期限",days:20,from:"service",basis:"自反诉送达起20天(以送达日近似锚定)",rule:"CPLR 3011/3012"}],
                risks:["对方 3211 动议获准可能给予 leave to replead","counterclaim 未及时 Reply 可能视为自认其主张","商事庭对 RJI 后的 preliminary conference 时间有要求"],
                done:["已分析答辩中的 affirmative defenses 与可利用自认","若有 counterclaim，已在20天内 Reply","若被 3211 动议，已评估修改 vs 抗辩并按期 opposition"],
                flags:["律师未应对对方 3211 动议的时间表","对 counterclaim 的 Reply 期限未提示","未评估答辩揭示的新风险敞口"],
                ask:["对方答辩/抗辩有哪些要点？有无可利用自认？","若对方 3211 动议，我方如何应对？时间表？","如有 counterclaim，我方 Reply 期限是哪天？"],
                source:["CPLR 3011（Reply）","CPLR 3025(a)（修改诉状）","CPLR 3211（动议）"],
                hq:["评估答辩与反诉揭示的风险敞口","决定是否提前申请 summary judgment","核准应对 3211 动议的策略"]
              },
              defendant:{
                docs:["答辩状 Answer（逐项 admit/deny + affirmative defenses，CPLR 3018）","（如有反请求）反诉 Counterclaim / 对共同被告 Cross-claim","（如选择）预答辩动议 CPLR 3211(a)"],
                limits:["答辩：送达后 20 或 30 天（依送达方式，CPLR 320）","3211 预答辩动议延展答辩至裁定后 10 天（CPLR 3211(f)）","修改答辩 as of right：送达后20天内（CPLR 3025(a)）"],
                deadlines:[{label:"答辩期限(州内personal送达)",days:20,from:"service",basis:"州内personal delivery后20天(CPLR 320)",rule:"CPLR 320"}],
                risks:["未明确否认的指控视为自认(CPLR 3018(a))","affirmative defenses 须在答辩或3211动议中提出，否则部分放弃(如管辖/送达抗辩)","counterclaim 时效独立，勿遗漏","商事庭须随首次提交公司披露声明(Rule 35)"],
                done:["答辩已逐项 admit/deny/陈述不知，列全 affirmative defenses","已在20/30天内提交","若提 counterclaim，已一并提出","若提 3211 动议，理由充分且保全了管辖/送达抗辩"],
                flags:["答辩对部分指控未明确否认(自认风险)","管辖/送达抗辩未在答辩或3211中提出(放弃风险)","counterclaim 遗漏或时效误算","逾期风险未被主动预警"],
                ask:["答辩是否对每项指控明确回应、列全抗辩？","管辖/送达抗辩是否已保全(在答辩或3211中)？","是否提起 counterclaim？时效是否无虞？","答辩是否在20/30天内提交、已被 NYSCEF 接收？"],
                source:["CPLR 3018（答辩内容/自认）","CPLR 320（答辩期）","CPLR 3019（反诉/交叉请求）","CPLR 3211（动议保全抗辩）"],
                hq:["核准答辩主张与抗辩理由","决定是否提起 counterclaim 及其商业意义","确认是否提 3211 预答辩动议"]
              }
            }
          },
          {
            id:"ny_n3", phase:"证据阶段", title:"证据披露（Disclosure）", subtitle:"CPLR Article 31 + 商事庭e-discovery", sub:"discovery",
            duration:{lo:3,hi:12,unit:"月",note:"纽约 disclosure(CPLR Art.31)标准为'full disclosure of all matter material and necessary'。工具含 bill of particulars、文件需求(3120)、证言(EBT)、书面询问(3130，但与bill of particulars不可并用同一方)。商事庭 e-discovery 规则更严、不自动 stay。",cum:"送达后约3–12个月"},
            shared:{
              docs:["细节清单需求 Demand for Bill of Particulars（CPLR 3041）","文件披露与查阅需求 Notice for Discovery & Inspection（CPLR 3120）","证言通知 Notice of Deposition / EBT（CPLR 3107）","书面询问 Interrogatories（CPLR 3130，与 bill of particulars 不可对同一方并用）","承认通知 Notice to Admit（CPLR 3123）","保密协议 / e-discovery 方案（商事庭 Rule 11 系列）"],
              limits:["disclosure 由 preliminary conference order 设定时间表（商事庭 RJI 后约45天内召开 PC）","对 Notice to Admit 的回应：20 天内否认或说明，否则视为承认（CPLR 3123）","商事庭 disclosure 不自动 stay（即便有 3211 动议，除非法院另命）","文件/质询回应一般 20 天（CPLR 3120/3133）"],
              deadlines:[{label:"Notice to Admit 回应期限",days:20,from:"order",basis:"自 Notice to Admit 送达起20天(逾期视为承认)",rule:"CPLR 3123"},{label:"披露时间表(依preliminary conference order)",days:null,from:"order",basis:"由 PC order 个案设定",rule:"CPLR Art.31 / 商事庭规则"}],
              risks:["★Notice to Admit 漏答=视为承认(CPLR 3123)，与加州 RFA 类似的陷阱","'material and necessary'(Allen v Crowell-Collier)标准宽泛，披露范围常有争议","interrogatories 与 bill of particulars 不可对同一方并用(CPLR 3130)","商事庭 e-discovery(Rule 11-c/e)要求 meet and confer、比例原则、ESI 议定","work product(3101(c))与 material prepared for litigation(3101(d))特免须妥善主张"],
              done:["已按 PC order 时间表完成各项 disclosure","★Notice to Admit 已在20天内逐条回应、未漏答","bill of particulars 已充分、未与 interrogatories 冲突","商事庭案件已完成 ESI meet and confer 并妥善主张特免"],
              flags:["★律师未提示 Notice to Admit 漏答视为承认","误用 interrogatories + bill of particulars 于同一方","以为 3211 动议自动 stay disclosure(商事庭不自动)","对商事庭 e-discovery 比例与 ESI 要求不熟"],
              ask:["★所有 Notice to Admit 是否已20天内逐条回应？有无视为承认风险？","disclosure 时间表(PC order)是什么？是否按期？","商事庭 e-discovery 的 ESI 方案是否已议定？","我方特免(work product 等)如何主张？对方披露是否完整？"],
              source:["CPLR 3101（披露范围 material and necessary）","CPLR 3041（bill of particulars）","CPLR 3120（文件披露）","CPLR 3123（Notice to Admit 视为承认）","CPLR 3130（询问限制）","商事庭 Rule 11-c/11-e（e-discovery）"],
              hq:["评估己方披露暴露风险与特免权","核准 e-discovery / ESI 范围与成本","决定是否对对方动议强制披露(CPLR 3124)","★确认 Notice to Admit 回应万无一失"]
            }
          },
          {
            id:"ny_n4", phase:"证据阶段", title:"专家披露 / 结案准备", subtitle:"Expert Disclosure / Note of Issue",
            duration:{lo:1,hi:4,unit:"月",note:"专家披露与结案准备。一般法院专家披露较有限(CPLR 3101(d))；商事庭可要求更完整专家披露。disclosure 完成后提交 Note of Issue 表示案件备审。",cum:"送达后约8–16个月"},
            shared:{
              docs:["专家披露 Expert Disclosure（CPLR 3101(d)，商事庭可要求报告与证言）","结案通知 Note of Issue + Certificate of Readiness（disclosure 完成后）","审前会议材料"],
              limits:["专家披露按 PC order / 商事庭规则时间表","Note of Issue 在 disclosure 完成后提交，触发后续审判排期与 summary judgment 120天窗口"],
              deadlines:[{label:"专家披露/Note of Issue(依PC order)",days:null,from:"order",basis:"由 PC order 与商事庭规则个案设定",rule:"CPLR 3101(d) / 商事庭规则"}],
              risks:["一般法院专家披露有限(不强制专家证言)，商事庭可能要求更多","Note of Issue 过早提交(disclosure 未完成)可能被对方动议 vacate","专家未及时披露可能限制其作证"],
              done:["专家已按时间表充分披露(商事庭含报告/证言如要求)","disclosure 确已完成方提交 Note of Issue + Certificate of Readiness","对方专家已审阅、标出可质疑点"],
              flags:["disclosure 未完成即提交 Note of Issue(被 vacate 风险)","专家披露不符商事庭更高要求","Note of Issue 时点与 summary judgment 窗口的衔接被忽略"],
              ask:["专家披露是否符合(商事庭)要求？时间表如何？","Note of Issue 何时提交？disclosure 是否确已完成？","对方专家有哪些可质疑点？"],
              source:["CPLR 3101(d)（专家披露）","CPLR 3402（Note of Issue）","22 NYCRR 202.21（Certificate of Readiness）"],
              hq:["核准专家选任与费用","评估专家意见对案件影响","确认 Note of Issue 时点对后续动议/审判的影响"]
            }
          },
          {
            id:"ny_n5", phase:"审前阶段", title:"简易判决 / 调解", subtitle:"Summary Judgment / ADR",
            duration:{lo:2,hi:8,unit:"月",note:"审前动议与 ADR。Summary judgment 须在 Note of Issue 提交后120天内(商事庭/22 NYCRR 3212)。纽约鼓励 ADR，商事庭有调解项目。某些动议商事庭要求预先通知(Rule 24)。",cum:"送达后约12–22个月"},
            shared:{
              docs:["简易判决动议 Motion for Summary Judgment（CPLR 3212，附 Statement of Material Facts，商事庭 Rule 19-a）","（商事庭部分动议）预先通知 letter（Rule 24）","和解材料 / ADR 提交","CPLR 3211(g)/反 SLAPP 等特殊动议(如适用)"],
              limits:["Summary judgment：Note of Issue 提交后 120 天内（22 NYCRR 3212；法院可设更早期限，不早于 Note of Issue 后30天）","商事庭某些动议(非 discovery/dispositive)须预先通知(Rule 24(b))"],
              deadlines:[{label:"简易判决动议期限",days:120,from:"order",basis:"自 Note of Issue 提交起120天(22 NYCRR 3212)",rule:"22 NYCRR 202.8-g / CPLR 3212(a)"}],
              risks:["错过120天 summary judgment 窗口(无 good cause 则不予受理，Brill v City of New York)","商事庭 Rule 19-a 须附编号的 Statement of Material Facts，遗漏影响动议","和解须评估纽约不像加州有 998 式费用转移(美式各付律师费)"],
              done:["如提 summary judgment，已在 Note of Issue 后120天内提交","已附商事庭 Rule 19-a Statement of Material Facts","已评估并(如适合)推进调解/ADR","商事庭动议预先通知要求已遵守"],
              flags:["律师未提示 summary judgment 120天硬窗口(Brill 风险)","商事庭 Rule 19-a Statement 遗漏或不规范","对动议预先通知(Rule 24)程序不熟"],
              ask:["是否提 summary judgment？Note of Issue 后120天的截止日是哪天？","Rule 19-a Statement of Material Facts 是否齐备？","是否应推进调解？纽约费用规则下的和解杠杆如何？","商事庭动议预先通知是否需要？"],
              source:["CPLR 3212（简易判决）","22 NYCRR 202.8-g（120天窗口）","商事庭 Rule 19-a（Statement of Material Facts）","商事庭 Rule 24（动议预先通知）"],
              hq:["核准和解授权额度与谈判底线","决定是否提 summary judgment 及其成本效益","评估 ADR 策略"]
            }
          },
          {
            id:"ny_n6", phase:"审判阶段", title:"庭审 / 判决", subtitle:"Trial & Judgment",
            duration:{lo:2,hi:8,unit:"月",note:"庭审与判决。含审前会议、动议 in limine、证人证物准备。法官审(bench)须60天内出判决(CPLR 4213(c))。判决登记并送达 Notice of Entry 触发上诉30天。",cum:"送达后约18–30个月"},
            shared:{
              docs:["审前会议材料 / 证人证物清单","动议 in limine","审判备忘 / 拟议事实认定(bench trial)","判决后：判决 Judgment + 判决登记通知 Notice of Entry"],
              limits:["陪审团要求：若 Note of Issue 未含 jury demand，对方收到后15天内可自行 demand（CPLR 4102）","bench trial 判决：法院须60天内作出（CPLR 4213(c)）","Notice of Entry 送达触发上诉30天期限"],
              deadlines:[{label:"判决后行动窗口(上诉期触发)",days:null,from:"order",basis:"Notice of Entry 送达触发上诉30天",rule:"CPLR 5513"}],
              risks:["jury demand 时限(15天)错过可能放弃陪审审理","动议 in limine 准备不足影响证据采纳","判决后未及时考虑上诉(30天)或执行"],
              done:["证人证物、in limine、审判备忘按要求准备","jury demand 已按时处理(如需)","已就庭审结果向总部书面汇报","判决登记并送达 Notice of Entry 后即时启动上诉/执行评估"],
              flags:["庭审后律师汇报笼统、未逐争点说明","jury demand 是否及时未确认","对判决后30天上诉窗口(纽约比加州短)未主动提示"],
              ask:["逐争点看，判决结果与理由是什么？","Notice of Entry 何时送达？上诉30天到期日是哪天？","建议上诉还是执行？成本与胜算？","判决款项、利息(纽约判决利率9%)的具体数额？"],
              source:["CPLR 4102（陪审要求）","CPLR 4213（bench判决60天）","CPLR 5513（上诉期触发）","CPLR 5004（判决利息9%)"],
              hq:["庭审策略与出庭安排的最终核准","判决结果的商业影响评估","判决后立即决定执行或上诉"]
            }
          },
          {
            id:"ny_n7", phase:"判决后", title:"上诉 / 执行", subtitle:"Appeal / Enforcement",
            duration:{lo:2,hi:18,unit:"月",note:"上诉/执行。上诉30天提交notice、6个月内perfect(交开庭状)。纽约特有：允许中间命令(interlocutory)上诉。执行工具多(restraining notice/income execution/property execution)。跨境执行另循当地承认。",cum:"判决后，上诉审/跨境执行更久"},
            roles:{
              plaintiff:{
                docs:["（胜诉执行）限制通知 Restraining Notice（CPLR 5222）/ 执行令 Execution（CPLR 5230）/ 信息传票","（如上诉）上诉通知 Notice of Appeal","判决利息计算(纽约9%/年)"],
                limits:["上诉通知：Notice of Entry 送达后 30 天（CPLR 5513），perfect 上诉 6 个月内（22 NYCRR 1250.9）","判决有效期 20 年（CPLR 211(b)）；restraining notice 有效1年可续"],
                deadlines:[{label:"上诉通知提交期限",days:30,from:"order",basis:"自 Notice of Entry 送达起30天",rule:"CPLR 5513"}],
                risks:["跨境执行需在被告资产所在国承认与执行纽约判决","纽约 restraining notice 可快速冻结银行账户(强力工具)","纽约允许中间命令上诉，注意把握时机"],
                done:["已在30天内决定是否上诉","胜诉后已选执行工具并启动(restraining notice/execution)","跨境执行已评估目标国承认可行性","判决利息(9%)已准确计算"],
                flags:["律师未主动提示上诉/执行时限","胜诉后执行迟缓、未用 restraining notice 快速冻结","跨境执行未评估资产所在国承认问题"],
                ask:["是否上诉？30天窗口的最后一天是哪天？","执行是否用 restraining notice 快速冻结被告账户？","若跨境执行，目标国是否承认纽约判决？","判决利息(9%)累计到今天是多少？"],
                source:["CPLR 5513（上诉期）","CPLR 5222（restraining notice）","CPLR 5230（执行令）","CPLR 5004（9%利息）"],
                hq:["决定是否上诉（成本/胜算/商业影响）","核准跨境执行策略与当地代理","评估判决债务回收可行性"]
              },
              defendant:{
                docs:["（如败诉上诉）上诉通知 Notice of Appeal","（如暂缓执行）CPLR 5519 自动/酌定 stay 安排(金钱判决须 undertaking)","判决款项支付安排"],
                limits:["上诉通知：30 天（CPLR 5513）","金钱判决上诉：提供 undertaking 可获自动 stay（CPLR 5519(a)(2)）"],
                deadlines:[{label:"上诉通知提交期限",days:30,from:"order",basis:"自 Notice of Entry 送达起30天",rule:"CPLR 5513"}],
                risks:["金钱判决须提供 undertaking 方能自动暂缓执行(CPLR 5519)","逾期上诉不可恢复","未及时支付触发9%利息累积、restraining notice 冻结风险"],
                done:["已在30天内决定是否上诉","若上诉且需暂缓，已按 CPLR 5519 安排 undertaking","若不上诉，已安排判决款项支付","已评估上诉胜算与成本效益并报总部"],
                flags:["律师未提示金钱判决暂缓须 undertaking(CPLR 5519)","对30天上诉窗口预警不足","未给出支付vs上诉(含 undertaking 成本)的对比"],
                ask:["是否上诉？30天到期日是哪天？","暂缓执行需多大金额的 undertaking(CPLR 5519)？","上诉胜算与总成本评估？","若支付，金额(含9%利息)与时间安排？"],
                source:["CPLR 5513（上诉期）","CPLR 5519（暂缓执行 undertaking）","CPLR 5004（9%利息）"],
                hq:["决定是否上诉及安排 undertaking","核准判决款项支付或担保安排","评估上诉的成本效益"]
              }
            }
          }
        ]
      },

      service:{
        label:"送达流程（含跨国 · 海牙公约）",
        nodes:[
          {
            id:"ny_s1", phase:"境内送达", title:"境内送达 — 多种方式", subtitle:"Personal / Substituted (CPLR 308)",
            shared:{
              docs:["传票 Summons + 诉状 Complaint","送达证明 Affidavit of Service"],
              limits:["送达须自立案起 120 天内完成（CPLR 306-b）","personal delivery(308(1))：交付即完成、答辩20天","替代送达(308(2) deliver+mail / 308(4) affix+mail)：证明提交后第10天完成、答辩30天","送达完成日决定答辩期起算"],
              deadlines:[{label:"送达完成期限",days:120,from:"filing",basis:"自立案起120天(CPLR 306-b)",rule:"CPLR 306-b"}],
              risks:["120天送达期限较短，逾期须申请延长","308(2)/(4) 替代送达须先合理努力 personal delivery(due diligence)","对法人送达按 CPLR 311（向高管/代理人）","送达方式直接影响答辩20/30天"],
              done:["已按被告类型选择合法送达方式","已正确判定送达'完成日'(personal即时/替代送达第10天)","已提交 Affidavit of Service","送达在立案后120天内完成"],
              flags:["律师称已送达却无 Affidavit of Service","对送达'完成日'(影响答辩起算)说不清","替代送达未先尽 due diligence","对法人送达对象是否合规未说明"],
              ask:["以何种方式送达？'完成日'是哪天？答辩20天还是30天？","Affidavit of Service 是否已提交？","对法人是否按 CPLR 311 送达了正确对象？","送达是否在立案后120天内完成？"],
              source:["CPLR 306-b（120天）","CPLR 308（个人送达方式）","CPLR 311（法人送达）","CPLR 320（答辩期）"],
              hq:["确认被告(含关联实体)准确送达地址与代理人","评估送达难度对答辩起算与120天期限影响"]
            }
          },
          {
            id:"ny_s2", phase:"跨国送达", title:"境外送达", subtitle:"Service Outside State (CPLR 313)",
            shared:{
              docs:["传票 + 诉状（如目标国要求附译本）","境外送达证明"],
              limits:["境外送达(CPLR 313)：可按 CPLR 308 等方式在境外完成，答辩30天","须受海牙公约约束","120天送达期限同样适用，境外送达常需申请延长"],
              deadlines:[{label:"送达完成期限(120天，常需延长)",days:120,from:"filing",basis:"自立案起120天(CPLR 306-b)，境外常申请延长",rule:"CPLR 306-b / 313"}],
              risks:["须符合海牙公约——目标国对送达方式有保留的(如中国)须走中央机关","境外送达耗时常超120天，须及时申请 interest of justice 延长","境外送达证明标准更高"],
              done:["已确认目标国是否海牙缔约国及其保留","已按合规途径(公约/313)送达","已取得境外送达证明","已就120天期限申请必要延长"],
              flags:["律师对目标国海牙保留(如中国禁邮寄)未核实","以普通方式送达禁邮寄国家","120天将届却未申请延长"],
              ask:["目标国是否海牙缔约国？对送达方式有何保留？","采用何种合规途径送达？","境外送达预计耗时？是否已申请120天延长？","境外送达证明是否充分？"],
              source:["CPLR 313（境外送达）","CPLR 306-b（120天）","Hague Service Convention 1965"],
              hq:["确认被告所在国及是否海牙公约缔约国","评估境外送达对120天期限与整体时间表的影响","核准译本与公约送达的时间与成本预算"]
            }
          },
          {
            id:"ny_s3", phase:"跨国送达", title:"海牙公约途径送达", subtitle:"Hague Convention Central Authority",
            shared:{
              docs:["海牙送达请求书 USM-94","待送达文书及目标国要求的译本","送达证明(目标国中央机关出具)"],
              limits:["经目标国中央机关转递，耗时因国而异(常数月)","须符合目标国对送达方式的保留与语言要求"],
              deadlines:[{label:"公约送达耗时(数月)",days:null,from:"order",basis:"经目标国中央机关转递",rule:"Hague Service Convention 1965"}],
              risks:["部分国家(如中国)只接受中央机关正式途径，禁邮寄/私人送达","译本不合规将被退回","公约送达耗时常超120天送达期限，须尽早启动并申请延长"],
              done:["USM-94 请求书及随附文件、译本齐备","已确认目标国接受的送达方式","已通过中央机关启动并跟踪、已就120天申请延长"],
              flags:["律师未确认目标国送达方式保留","译本要求未核实，存在退回风险","对公约送达耗时与120天期限冲突预估不足"],
              ask:["目标国对海牙送达有哪些保留/语言要求？","USM-94 及译本是否齐备合规？","预计送达完成需多久？120天期限是否已申请延长？"],
              source:["Hague Service Convention 1965","CPLR 313","USM-94（请求书）"],
              hq:["确认目标国对送达方式的具体保留/要求","核准译本制作与公约送达的时间与成本预算","评估送达耗时对120天期限的影响"]
            }
          }
        ]
      },

      discovery:{
        label:"证据披露流程（Disclosure · Art.31）",
        nodes:[
          {
            id:"ny_d1", phase:"书面披露", title:"细节清单 / 文件披露 / 承认通知", subtitle:"Bill of Particulars / D&I / Notice to Admit",
            shared:{
              docs:["细节清单需求与回应 Demand for / Bill of Particulars（CPLR 3041-3044）","文件披露查阅 Notice for Discovery & Inspection（CPLR 3120）","书面询问 Interrogatories（CPLR 3130）","承认通知 Notice to Admit（CPLR 3123）"],
              limits:["Notice to Admit 回应：20 天内否认/说明，否则视为承认（CPLR 3123）","文件/询问回应一般 20 天（CPLR 3120/3133）","interrogatories 与 bill of particulars 不可对同一方并用（CPLR 3130）"],
              deadlines:[{label:"Notice to Admit 回应期限",days:20,from:"order",basis:"自送达起20天(逾期视为承认)",rule:"CPLR 3123"},{label:"文件/询问回应期限",days:20,from:"order",basis:"自需求送达起20天",rule:"CPLR 3120/3133"}],
              risks:["★Notice to Admit 漏答=视为承认(CPLR 3123)","误用 interrogatories + bill of particulars 于同一方(3130 禁止)","披露范围'material and necessary'宽泛，常起争议","特免(work product/trial preparation)须妥善主张"],
              done:["★Notice to Admit 已20天内逐条回应","bill of particulars 充分、未与 interrogatories 冲突","文件披露按期、特免妥善主张","已审查对方披露完整性"],
              flags:["★Notice to Admit 漏答风险未提示","interrogatories 与 bill of particulars 并用同一方","披露不完整却未质疑"],
              ask:["★所有 Notice to Admit 是否20天内逐条回应？","bill of particulars 是否充分、合规？","对方披露是否完整？特免如何主张？"],
              source:["CPLR 3041（bill of particulars）","CPLR 3120（文件披露）","CPLR 3123（Notice to Admit）","CPLR 3130（询问限制）"],
              hq:["评估己方披露暴露与特免权","★确认 Notice to Admit 万无一失","核准 e-discovery 成本"]
            }
          },
          {
            id:"ny_d2", phase:"证言/动议", title:"证言 / 动议强制", subtitle:"EBT / Motion to Compel (CPLR 3124)",
            shared:{
              docs:["证言通知 Notice of Deposition / EBT（CPLR 3107）","非当事人证言传票 Subpoena","动议强制披露 Motion to Compel（CPLR 3124）/ 制裁动议（CPLR 3126）"],
              limits:["证言按 PC order 时间表安排","动议强制：CPLR 3124（无固定天数，但须在 disclosure 期内及时）","商事庭部分要求 meet and confer / 致函法官先行"],
              deadlines:[{label:"披露动议时点(依PC order/及时)",days:null,from:"order",basis:"由 PC order 与商事庭实务确定",rule:"CPLR 3124 / 商事庭规则"}],
              risks:["拒绝披露可被 CPLR 3126 制裁(最重可剔除诉答/视为认定)","商事庭实体证言(EBT)程序与公司证人指定(类似 30(b)(6))须注意","证言须在 Note of Issue 前完成"],
              done:["证言已按 PC order 安排并在 Note of Issue 前完成","对不充分披露已及时动议强制(3124)或制裁(3126)","已满足商事庭 meet and confer / 致函要求"],
              flags:["披露争议未及时通过 3124 动议解决","证言安排晚于 Note of Issue","未善用 3126 制裁应对对方不披露"],
              ask:["证言是否按时间表在 Note of Issue 前完成？","对方不充分披露是否已动议强制/制裁？","商事庭披露争议的 meet and confer 是否完成？"],
              source:["CPLR 3107（证言）","CPLR 3124（动议强制）","CPLR 3126（制裁）","商事庭披露争议规则"],
              hq:["决定是否对对方动议强制/制裁","核准证言与专家费用","确认披露时间表与 Note of Issue 衔接"]
            }
          }
        ]
      },

      interim:{
        label:"保全 / 临时措施流程",
        nodes:[
          {
            id:"ny_i1", phase:"财产", title:"诉前/诉中资产扣押", subtitle:"Attachment (CPLR 6201)",
            shared:{
              docs:["扣押动议 Motion for Order of Attachment + 支持誓章（CPLR 6212）","undertaking（CPLR 6212(b)，扣押担保）","（紧急）临时扣押 ex parte 申请"],
              limits:["扣押可 ex parte 取得，但须在取得后一定期限内动议确认（CPLR 6211(b)，通常5日内）","扣押 grounds 须符合 CPLR 6201 列举情形之一"],
              deadlines:[{label:"ex parte扣押后确认动议(约5日)",days:null,from:"order",basis:"取得 ex parte 扣押后约5日内须动议确认(CPLR 6211(b))",rule:"CPLR 6211(b)"}],
              risks:["★金钱之诉求只能用 attachment，不能用 preliminary injunction 冻结资产(Credit Agricole 规则)——纽约特有重要陷阱","6201(1)外国公司未在纽约注册即可作为扣押 grounds——契合跨国被告","6201(3)须证明'实际欺诈意图'(intent to defraud)，门槛高、法院严格解释","须提供 undertaking，错误扣押须赔偿","扣押令对纽约境外资产效力有限"],
              done:["已确认符合 CPLR 6201 扣押 grounds(尤其6201(1)外国公司/6201(3)转移资产)","已避免对金钱之诉错误申请 injunction","若 ex parte，已在约5日内动议确认","已提供合规 undertaking"],
              flags:["★律师对金钱之诉错误寻求 preliminary injunction(应用 attachment)","6201(3)欺诈意图证据薄弱却强行申请","ex parte 扣押后未及时确认","未提示 undertaking 赔偿风险"],
              ask:["本案符合 CPLR 6201 哪一项扣押 grounds？","★是金钱之诉吗？若是，是否应用 attachment 而非 injunction？","6201(3)的'欺诈意图'有何证据支撑？","undertaking 的赔偿风险敞口多大？ex parte 后确认动议是否及时？"],
              source:["CPLR 6201（扣押 grounds）","CPLR 6211（ex parte 扣押与确认）","CPLR 6212（动议与 undertaking）","Credit Agricole v Rossiyskiy（金钱之诉不可用injunction）"],
              hq:["确认是否符合扣押法定 grounds(尤其针对外国被告)","核准扣押 undertaking 的财务担保","评估扣押对被告关系与跨境资产保全的影响"]
            }
          },
          {
            id:"ny_i2", phase:"禁令", title:"临时限制令 / 初步禁令", subtitle:"TRO / Preliminary Injunction (CPLR 6301)",
            shared:{
              docs:["TRO 与初步禁令动议 + 支持誓章（CPLR 6311/6312）","undertaking（CPLR 6312(b)）","说明紧急性与(如 ex parte)不通知理由"],
              limits:["初步禁令须符合 CPLR 6301：须有特定'subject matter'(标的物)","TRO 可 ex parte 紧急取得，随后排期初步禁令听证"],
              deadlines:[{label:"TRO后初步禁令听证(依命令)",days:null,from:"order",basis:"由法院在TRO中指定",rule:"CPLR 6301/6313"}],
              risks:["★纯金钱之诉求不符 6301'subject matter'要求，不能用初步禁令保全资产(须改用 attachment)","三要件：胜诉可能性 + 不可弥补损害 + 利益平衡","须提供 undertaking，禁令错误须赔偿","ex parte TRO 须充分披露"],
              done:["已确认本案有适格'subject matter'(非纯金钱)方申请禁令","禁令动议已论证三要件","已提供 undertaking","若 ex parte，已尽通知/披露义务"],
              flags:["★对纯金钱之诉错误申请初步禁令(6301不适用)","三要件论证薄弱","未提示 undertaking 赔偿风险"],
              ask:["★本案是否有适格 subject matter？还是纯金钱之诉应改用 attachment？","禁令三要件如何论证？","undertaking 的赔偿风险敞口多大？","初步禁令听证是哪天？"],
              source:["CPLR 6301（禁令 subject matter 要求）","CPLR 6312（undertaking）","CPLR 6313（TRO）","Credit Agricole v Rossiyskiy"],
              hq:["评估本案是否适格申请禁令(vs attachment)","核准 undertaking 的财务担保","评估禁令策略与对被告关系影响"]
            }
          }
        ]
      }
    }
  },
  sg:{
    name:"新加坡",
    system:"普通法（混合）",
    court:"新加坡高等法院 总民事庭（General Division, High Court）",
    status:"full",
    note:"依据《2021年法院规则》(ROC 2021，2022-04-01 起施行) 及《最高法院实务指示2021》，截至 2026 年 1 月。ROC 2021 大幅改革：废除传统 discovery、改文件出示(O.11)，引入单一申请待决(SAPT)。投入正式核查前仍需当地律师复核。",
    flows:{

      litigation:{
        label:"民事诉讼主流程",
        nodes:[
          {
            id:"sg_n1", phase:"起诉阶段", title:"起诉 / 应诉准备", subtitle:"原诉申索与送达", sub:"service",
            duration:{lo:1,hi:5,unit:"周",note:"起诉/应诉准备。诉状须与原诉申索一并或14天内送达；境内须14天内、境外28天内采取合理送达步骤，否则案件可能被驳回。",cum:"起点"},
            roles:{
              plaintiff:{
                docs:["原诉申索 Originating Claim（Form 8/9）","申索陈述 Statement of Claim（须附真实性陈述 Statement of Truth）","立案费缴纳凭证（eLitigation 电子立案）"],
                limits:["原诉申索有效送达期：自签发起 3 个月（O.6 r.3，较旧规6个月减半）","境内须 14 天内、境外 28 天内采取合理送达步骤（O.6 r.11）","有效期最多延展 2 次、每次≤3个月（特殊情形除外）"],
                deadlines:[{label:"原诉申索送达有效期届满",days:90,from:"filing",basis:"自签发日起3个月",rule:"ROC 2021 O.6 r.3"},{label:"境内合理送达步骤期限",days:14,from:"filing",basis:"签发后14天内（境内送达）",rule:"ROC 2021 O.6 r.11(4)"}],
                risks:["未在3个月有效期内送达，需申请延展且次数受限","境内14天/境外28天未采取合理送达步骤，案件可能被驳回（O.9 r.5）","申索陈述须附真实性陈述，遗漏将有瑕疵"],
                done:["原诉申索与申索陈述已签发并附真实性陈述","已确认被告准确法律名称与可送达地址（含境内/境外判断）","已在签发后14天(境内)/28天(境外)内启动送达","诉因各要素有事实支撑，可经受剔除(striking out)申请"],
                flags:["律师称已起诉却拿不出签发的原诉申索与案号","对3个月送达有效期、合理送达步骤期限未主动说明","对境外送达需法院批准(O.8)只字未提","申索陈述缺真实性陈述"],
                ask:["请提供签发的原诉申索与案号，签发日是哪天？","3个月送达有效期截止日是哪天？目前送达进度？","被告在境内还是境外？境外是否已申请法院批准送达？","申索陈述是否附真实性陈述、能否经受剔除申请？"],
                source:["ROC 2021 O.6 r.2（签发）","O.6 r.3（3个月有效期）","O.6 r.11（合理送达步骤）","O.9 r.5（未尽力送达可驳回）"],
                hq:["确认起诉的商业目标与可执行性（被告资产所在地）","核准诉讼预算与律师费上限","确认是否同时寻求临时救济（见保全子流程）","若被告境外，确认送达策略与额外时间成本"]
              },
              defendant:{
                docs:["收到的原诉申索 + 申索陈述（核对签发与送达）","送达情况记录（送达日 = 各期限起算点）","内部事实与证据初步盘点"],
                limits:["意向通知 Notice of Intention to Contest：境内 14 天 / 境外 21 天（自申索陈述送达起）","答辩 Defence：境内 21 天 / 境外 5 周（自申索陈述送达起）","逾期未答辩，原告可申请缺席判决"],
                deadlines:[{label:"意向通知期限（境内）",days:14,from:"service",basis:"自申索陈述送达起14天（境内）",rule:"ROC 2021 O.6 r.6"},{label:"答辩提交期限（境内）",days:21,from:"service",basis:"自申索陈述送达起21天（境内）",rule:"ROC 2021 O.6 r.7"}],
                risks:["两道期限易混淆：先14天意向通知、再21天答辩（境内）","境外送达期限不同（21天/5周），勿套用境内","挑战管辖无需提交实体答辩，但须提交说明管辖异议的文件","逾期触发缺席判决"],
                done:["已准确记录送达日期与方式（含境内/境外判断）","已在境内14天/境外21天内提交意向通知","已在境内21天/境外5周内提交答辩，或提出管辖异议","若境外送达，已核查是否经法院批准、是否合规"],
                flags:["律师未第一时间确认准确送达日期与境内/境外属性","混淆意向通知与答辩两道期限","对境外送达是否经法院批准这一抗辩点未评估","临近期限才告知，压缩决策时间"],
                ask:["确切送达日期是哪天？我方在境内还是境外被送达？","意向通知和答辩的最后期限分别是哪天？","本次送达是否合法（境外是否经法院批准）？有无抗辩空间？","若应诉，答辩主张为何？是否同时挑战管辖？"],
                source:["ROC 2021 O.6 r.6（意向通知）","O.6 r.7（答辩）","O.2 r.5（管辖挑战）","缺席判决见实务指示"],
                hq:["立即确认收到原诉申索的准确日期与境内/境外属性","决策应诉 vs 和解 vs 管辖异议的总体策略","核准当地律师委任与费用"]
              }
            }
          },
          {
            id:"sg_n2", phase:"答辩阶段", title:"答辩 / 反诉 / 案件管理会议", subtitle:"争点形成 + 首次CC",
            duration:{lo:3,hi:8,unit:"周",note:"答辩与争点形成。案件管理会议(CC)在签发后境内8周/境外12周召开，法院据此发出审前指令。",cum:"送达后约1–2个月"},
            roles:{
              plaintiff:{
                docs:["收到的答辩状 Defence","（如有反诉）对反诉的答辩 Defence to Counterclaim（14天内）","（如获准）回辩 Reply — 须经法院许可"],
                limits:["对反诉的答辩：收到反诉后 14 天内","回辩需法院许可（默认不得提交进一步状之诉）","案件管理会议：签发后境内 8 周 / 境外 12 周"],
                deadlines:[{label:"对反诉的答辩期限",days:14,from:"service",basis:"自反诉送达起14天（近似以送达日锚定）",rule:"ROC 2021 O.6 r.9"}],
                risks:["默认不得提交回辩，仅否认对方主张无需回辩；需新主张才申请许可","反诉若遗漏单独答辩，可能被反诉缺席判决","CC 上须准备好对审前指令（含SAPT）的立场"],
                done:["已分析对方答辩、标出可利用的自认","若有反诉，已在14天内提交对反诉的答辩","已为案件管理会议准备审前指令立场（含SAPT安排）"],
                flags:["律师未指出对方答辩中的自认","收到反诉却未提示我方14天答辩期限","对首次CC的SAPT安排缺乏准备"],
                ask:["对方答辩有哪些对我方有利的自认？","如有反诉，我方对反诉的答辩期限是哪天？","首次CC上法院可能发什么指令？SAPT怎么安排？"],
                source:["ROC 2021 O.6 r.9（对反诉答辩）","O.6 r.10（进一步状之诉需许可）","O.9（案件管理会议）"],
                hq:["评估对方答辩与反诉揭示的风险敞口","决定SAPT中拟一并提出的中间申请","核准CC策略"]
              },
              defendant:{
                docs:["答辩状 Defence（附真实性陈述）","（如有）反诉状 Counterclaim（Form 13，与答辩一并）","（如挑战管辖）说明管辖异议的文件"],
                limits:["答辩：境内 21 天 / 境外 5 周（自申索陈述送达）","反诉应与答辩一并提交","案件管理会议：签发后境内 8 周 / 境外 12 周"],
                deadlines:[{label:"答辩提交期限（境内）",days:21,from:"service",basis:"自申索陈述送达起21天（境内）",rule:"ROC 2021 O.6 r.7"}],
                risks:["答辩须逐项明确承认/否认/不知，未明确否认可能视为承认","反诉应与答辩一并，否则需另行处理","挑战管辖不可与实体答辩混同，程序须分清"],
                done:["答辩已逐项回应申索陈述每段、附真实性陈述","已在境内21天/境外5周内提交并取得电子回执","若有反诉，已与答辩一并提交（Form 13）","若挑战管辖，已按O.2 r.5单独提交相应文件"],
                flags:["答辩对部分指控未明确否认（被默认承认风险）","反诉与答辩未一并提交","管辖挑战与实体答辩混同，程序瑕疵","逾期风险未被主动预警"],
                ask:["答辩是否对每项指控都明确回应？有无被默认承认风险？","答辩是否已被法院接收？电子回执在哪？","是否提起反诉？是否与答辩一并提交？","是否挑战管辖？程序上如何处理？"],
                source:["ROC 2021 O.6 r.7（答辩）","O.6 r.8（反诉）","O.2 r.5（管辖挑战）"],
                hq:["核准答辩主张与抗辩理由的法律立场","决定是否提起反诉及其商业意义","确认是否挑战管辖"]
              }
            }
          },
          {
            id:"sg_n3", phase:"证据阶段", title:"文件出示（非传统Discovery）", subtitle:"Production of Documents O.11", sub:"discovery",
            duration:{lo:1,hi:4,unit:"月",note:"文件出示。ROC 2021 废除传统discovery，改为更聚焦的文件出示：一般出示(依赖+已知不利文件)+特定出示申请。范围已收窄，不再允许\"追查线索\"式扩大。",cum:"送达后约2–6个月"},
            shared:{
              docs:["一般出示清单：己方将依赖的文件 + 己方已知对自己不利的文件","（如需）特定文件出示申请 O.11 r.3（指明特定文件或类别）","特免权文件主张清单"],
              limits:["按案件管理指令的时间表出示（常并入SAPT统一处理）","出示义务是持续性的——后续发现重要文件须补充出示"],
              deadlines:[{label:"文件出示（依案件管理指令）",days:null,from:"order",basis:"由案件管理/SAPT指令个案确定",rule:"ROC 2021 O.11 / 指令"}],
              risks:["范围已收窄：一般无法再要求\"会引出线索\"的文件（与旧规及NSW不同）","特定出示须证明文件的相关性与重要性(materiality)","出示文件未经许可不得用于本案外用途（O.11 r.10，Riddick原则）","特免权文件不必出示，但主张须妥当；误披露不当然丧失特免（O.11 r.8(2)）"],
              done:["一般出示清单含\"将依赖\"及\"已知不利\"两类文件","特定出示申请已界定具体文件/类别并证明重要性","特免权文件已妥善主张","已建立持续出示机制、审查对方清单完整性"],
              flags:["律师以旧式\"discovery\"思路要求宽泛文件（ROC 2021已收窄）","一般出示遗漏\"已知不利文件\"这一强制类别","对特免权主张一笔带过","未提示出示文件的用途限制(Riddick)"],
              ask:["一般出示是否包含我方\"已知不利文件\"？","特定出示的相关性与重要性如何证明？","对方出示是否完整？有无明显应有却缺失的文件？","出示文件的用途限制如何遵守？"],
              source:["ROC 2021 O.11（文件出示）","O.11 r.3（特定出示）","O.11 r.8（特免权）","O.11 r.10（用途限制/Riddick）"],
              hq:["评估己方文件出示的暴露风险与特免权主张","核准电子文件出示范围与成本","决定是否申请对方特定出示"]
            }
          },
          {
            id:"sg_n4", phase:"证据阶段", title:"主询问证据 / 单一申请待决", subtitle:"AEIC + SAPT",
            duration:{lo:1,hi:3,unit:"月",note:"主询问书面证据(AEIC)交换与单一申请待决(SAPT)。SAPT要求各方将中间申请\"一次性\"集中提出，简化流程、加速到审理。",cum:"送达后约4–8个月"},
            shared:{
              docs:["主询问书面证据 Affidavits of Evidence-in-Chief (AEIC)","专家报告（如有）","单一申请待决 SAPT：集中提出的中间申请（如特定出示、简易判决、剔除等）"],
              limits:["AEIC 按法院指令时间表交换","SAPT：原则上各方一次性集中提出全部中间申请，逾时再申请须经法院许可说明必要性"],
              deadlines:[{label:"AEIC交换（依法院指令）",days:null,from:"order",basis:"由案件管理指令个案确定",rule:"ROC 2021 O.15 / 指令"}],
              risks:["SAPT机制下，未在单一申请中提出的中间申请，后续需额外许可","AEIC须聚焦争点，超范围或含不当内容会被质疑","专家证据须符合相关守则"],
              done:["AEIC已签署、聚焦争点、按指令交换","拟提中间申请已在SAPT中一次性集中提出","专家报告符合守则要求","对方AEIC已审阅、标出可质疑处"],
              flags:["律师零散提出中间申请，未善用SAPT（增加成本与延误）","AEIC超出争点或含传闻","错过SAPT窗口导致后续申请受阻"],
              ask:["拟提的中间申请是否已通过SAPT一次性提出？","AEIC交换时间表是什么？是否按期？","对方证据/AEIC有哪些可质疑点？","是否需要回应性专家报告？"],
              source:["ROC 2021 O.15（证据/AEIC）","O.9 r.9（SAPT单一申请待决）","专家证据守则"],
              hq:["核准关键证人与专家选任","决定SAPT中提出的全部中间申请清单","确认证据预算"]
            }
          },
          {
            id:"sg_n5", phase:"审前阶段", title:"案件管理 / 调解", subtitle:"CC指令与ADR",
            duration:{lo:1,hi:2,unit:"月",note:"案件管理会议指令与ADR。新加坡强烈鼓励调解，法院在CC上会探询ADR意愿；不合理拒绝ADR可能有不利费用后果。",cum:"送达后约6–9个月"},
            shared:{
              docs:["案件管理会议记录与法院指令","（如调解）调解简报","（如和解）和解要约 Offer to Settle（O.22，影响费用）"],
              limits:["法院在CC上探询ADR意愿（依五大理念之\"公平实效解决\"）","和解要约的费用后果按 O.22 计算"],
              deadlines:[{label:"和解要约相关期限（依要约条款/O.22）",days:null,from:"order",basis:"以要约载明及O.22规则为准",rule:"ROC 2021 O.22"}],
              risks:["不合理拒绝ADR可能导致不利费用后果","拒绝合理和解要约、最终判决更差，将承担加重费用","CC指令不遵守可能被罚款或迟交费"],
              done:["已评估并向总部报告和解区间与BATNA","ADR意愿已在CC上表态、有理有据","和解要约的费用杠杆已纳入策略","CC指令已知悉并遵守"],
              flags:["律师未分析对方和解要约的费用后果","建议拒绝ADR却未评估不利费用风险","CC指令遵守情况不明"],
              ask:["不接受调解/和解要约的费用风险有多大？","我方是否应发出 Offer to Settle 制造费用杠杆？","现实和解区间是多少？依据？","CC上法院下了哪些指令？是否都已遵守？"],
              source:["ROC 2021 五大理念（O.3 r.1）","O.22（和解要约）","O.9（案件管理）"],
              hq:["核准和解授权额度与谈判底线","决定ADR与调解策略","评估和解要约的费用风险"]
            }
          },
          {
            id:"sg_n6", phase:"审判阶段", title:"庭审 / 判决", subtitle:"Trial & Judgment",
            duration:{lo:2,hi:6,unit:"月",note:"庭审与判决。ROC 2021改革后商事案件常可在送达后6–9个月排上审理；庭审本身到判决作出视复杂度。",cum:"送达后约9–18个月"},
            shared:{
              docs:["审判文件册 Bundle of Documents","书面陈词 Written Submissions（注意页数上限）","判决后：判决书 Judgment / 命令 Order"],
              limits:["书面陈词等有页数上限，超出需许可并缴费","判决后利息按实务指示（如JID申请下5.33%）","判决后命令遵守期限依判决内容"],
              deadlines:[{label:"判决后行动窗口（上诉期触发）",days:null,from:"order",basis:"判决作出触发上诉时限",rule:"ROC 2021 O.18/O.19"}],
              risks:["书面陈词超页数上限被退或罚","文件册编纂遗漏关键证据","判决后未及时考虑上诉/执行时限"],
              done:["审判文件册完整、索引清晰","书面陈词覆盖每一争点且不超页数上限","已就庭审结果向总部书面汇报","判决后即时启动上诉/执行时限评估"],
              flags:["庭审后律师汇报笼统、未逐争点说明","对上诉时限未主动提示","执行或上诉的下一步建议缺失或拖延"],
              ask:["逐争点看，判决结果与理由是什么？","上诉时限的最后一天是哪天？","建议上诉还是执行？成本与胜算？","判决款项与利息的具体数额？"],
              source:["ROC 2021 O.15（审理）","O.17（判决与命令）","O.18/O.19（上诉）"],
              hq:["庭审策略与出庭安排的最终核准","判决结果的商业影响评估","判决后立即决定执行或上诉"]
            }
          },
          {
            id:"sg_n7", phase:"判决后", title:"上诉 / 执行", subtitle:"Appeal / Enforcement",
            duration:{lo:1,hi:10,unit:"月",note:"上诉/执行。上诉依案值与类型分流至上诉庭或上诉法院；执行视方式与是否跨境（外国判决承认与执行另循 O.60/REFJA/普通法）。",cum:"判决后，跨境执行更久"},
            roles:{
              plaintiff:{
                docs:["（胜诉执行）执行令 Enforcement Order（O.22 执行机制）","（如上诉）上诉通知 Notice of Appeal","判决利息计算"],
                limits:["上诉时限依规则与法院层级（须留意是否需上诉许可）","跨境执行依目标国及条约（REFJA/普通法）"],
                deadlines:[{label:"上诉通知提交期限（依规则）",days:null,from:"order",basis:"自判决/决定起算，依O.18/O.19及层级",rule:"ROC 2021 O.18/O.19"}],
                risks:["上诉可能需先取得许可（leave）","跨境执行需在被告资产所在国承认与执行新加坡判决","外国判决在新加坡执行循 O.60/REFJA 或普通法新诉"],
                done:["已在时限内决定是否上诉并（如需）提交上诉通知","胜诉后已选定执行方式并启动","跨境执行已评估目标国承认与执行可行性","判决利息已准确计算纳入追偿"],
                flags:["律师未主动提示上诉时限/是否需许可","胜诉后执行迟缓、未说明方式选择","跨境执行未评估资产所在国承认问题"],
                ask:["是否上诉？时限最后一天是哪天？是否需许可？","执行采用哪种方式？被告资产在哪？","若跨境执行，目标国是否承认新加坡判决？流程多长？","判决利息累计到今天是多少？"],
                source:["ROC 2021 O.18/O.19（上诉）","O.22（执行）","O.60 / REFJA（外国判决）"],
                hq:["决定是否上诉（成本/胜算/商业影响）","核准跨境执行策略与当地代理","评估判决债务回收可行性"]
              },
              defendant:{
                docs:["（如败诉上诉）上诉通知 + 上诉许可申请（如需）","（如申请暂缓执行）暂缓执行申请","判决款项支付安排"],
                limits:["上诉时限依规则与层级","暂缓执行宜在上诉同时尽快提出"],
                deadlines:[{label:"上诉通知提交期限（依规则）",days:null,from:"order",basis:"自判决/决定起算，依O.18/O.19及层级",rule:"ROC 2021 O.18/O.19"}],
                risks:["上诉不自动暂缓执行，需单独申请","逾期上诉需申请延期且未必获准","未及时支付触发额外执行成本与利息"],
                done:["已在时限内决定是否上诉","若上诉，已同时申请暂缓执行","若不上诉，已安排判决款项支付或担保","已评估上诉胜算与成本效益并报总部"],
                flags:["律师未提示上诉不自动暂缓执行","对上诉时限预警不足","未给出支付vs上诉的成本效益对比"],
                ask:["是否上诉？时限最后一天是哪天？是否需许可？","是否已申请暂缓执行？否则会被立即执行吗？","上诉胜算与总成本评估？","若支付，金额与时间安排？"],
                source:["ROC 2021 O.18/O.19（上诉）","O.22 r.13（暂缓执行相关）"],
                hq:["决定是否上诉及申请暂缓执行","核准判决款项支付或担保安排","评估上诉的成本效益"]
              }
            }
          }
        ]
      },

      service:{
        label:"送达流程（含跨国 · 海牙公约）",
        nodes:[
          {
            id:"sg_s1", phase:"境内送达", title:"境内个人/普通送达", subtitle:"Personal / Ordinary Service",
            shared:{
              docs:["原诉申索 + 申索陈述","送达证明 Memorandum of Service（Form 12）"],
              limits:["原诉申索自签发起 3 个月有效（O.6 r.3）","境内须签发后 14 天内采取合理送达步骤（O.6 r.11(4)）","下午5点后送达视为次日送达（O.7）"],
              deadlines:[{label:"原诉申索送达有效期届满",days:90,from:"filing",basis:"自签发日起3个月",rule:"ROC 2021 O.6 r.3"},{label:"境内合理送达步骤期限",days:14,from:"filing",basis:"签发后14天内",rule:"ROC 2021 O.6 r.11(4)"}],
              risks:["未尽合理送达努力，案件可能被驳回（O.9 r.5）","对法人送达须符合相应方式","送达证明缺失影响后续缺席判决"],
              done:["已按O.7对正确主体、正确方式完成送达","已制作送达证明(Form 12，载日期方式对象)","送达在3个月有效期内、且签发后14天内启动"],
              flags:["律师称已送达却无送达证明","送达日期记录模糊（影响后续期限起算）","对法人送达方式是否合规未说明"],
              ask:["送达证明在哪？送达日期、方式、对象是什么？","是否在签发后14天内启动、3个月有效期内完成？","对法人/商号送达方式是否合规？"],
              source:["ROC 2021 O.7（送达方式）","O.6 r.11（合理送达步骤）","O.9 r.5（未尽力可驳回）"],
              hq:["确认被告（含关联实体）准确送达地址","评估送达难度对时间表影响"]
            }
          },
          {
            id:"sg_s2", phase:"跨国送达", title:"境外送达 — 须法院批准", subtitle:"Service Out (O.8)",
            shared:{
              docs:["境外送达批准申请（O.8 r.1，须经法院批准）","支持申请的文件（说明案件与新加坡的连接点）","（如适用）延展原诉申索有效期的申请"],
              limits:["境外送达原诉申索须先取得法院批准（O.8 r.1，不同于NSW部分情形免许可）","境内须14天/境外须28天内采取合理送达步骤","已获境外送达批准后，同案其他文件送达无需再批"],
              deadlines:[{label:"境外合理送达步骤期限",days:28,from:"filing",basis:"签发后28天内（境外送达）",rule:"ROC 2021 O.6 r.11(7)"}],
              risks:["新加坡境外送达原诉须法院批准——比NSW更严，漏掉将致送达无效","须向法院证明案件与新加坡的恰当连接点","境外送达耗时长，应尽早申请并备延展"],
              done:["已就境外送达取得法院批准(O.8 r.1)","已向法院证明案件与新加坡的连接点","已在签发后28天内启动境外送达","已评估是否需同时延展原诉申索有效期"],
              flags:["律师未提及境外送达需法院批准这一前提","对案件与新加坡连接点的论证薄弱","对境外送达耗时与有效期延展缺乏规划"],
              ask:["境外送达是否已取得法院批准(O.8)？","向法院证明的连接点是什么？","预计境外送达耗时多久？是否需延展有效期？"],
              source:["ROC 2021 O.8 r.1（境外送达须批准）","O.8 r.2（境外送达方式）","O.6 r.11(7)（28天）"],
              hq:["确认被告所在国及是否海牙公约缔约国","评估境外送达对整体时间表的延迟","核准境外送达批准申请的法律论证"]
            }
          },
          {
            id:"sg_s3", phase:"跨国送达", title:"海牙公约途径送达", subtitle:"Hague Convention O.8 r.4A",
            shared:{
              docs:["海牙公约送达请求（经新加坡中央机关，O.8 r.4A / O.64 r.4A）","待送达文书及（如目标国要求）译本","（可选）送达证书请求"],
              limits:["经目标国中央机关转递，耗时因国而异（常数月）","须符合目标国对送达方式的保留"],
              deadlines:[{label:"公约送达耗时（数月）",days:null,from:"order",basis:"经目标国中央机关转递",rule:"ROC 2021 O.8 r.4A"}],
              risks:["部分国家对邮寄/私人送达有保留（如中国不接受邮寄送达）","译本要求不符将被退回","须先满足O.8境外送达批准前提"],
              done:["海牙请求已按O.8 r.4A/O.64 r.4A备齐","已按目标国要求提供合规译本","已确认目标国接受的送达方式（避开其保留）"],
              flags:["律师未确认目标国送达方式保留","译本要求未核实，存在退回风险","对公约送达耗时预期过于乐观"],
              ask:["目标国对海牙送达有哪些保留/特殊要求？","译本是否符合目标国要求？","预计送达完成需多久？是否考虑替代送达提速？"],
              source:["ROC 2021 O.8 r.4A（海牙送达）","O.64 r.4A（外国法律程序送达）","Hague Service Convention 1965"],
              hq:["确认目标国对送达方式的具体保留/要求","核准译本制作与公约送达的时间与成本预算","评估是否改用替代送达以提速"]
            }
          }
        ]
      },

      discovery:{
        label:"文件出示流程（Production O.11）",
        nodes:[
          {
            id:"sg_d1", phase:"申请", title:"一般出示 / 特定出示", subtitle:"General / Specific Production",
            shared:{
              docs:["一般出示清单（依赖文件 + 已知不利文件）","（如需）特定出示申请 O.11 r.3","（如诉前）诉前出示申请 O.11 r.11"],
              limits:["一般出示按案件管理指令时间表","特定出示须证明相关性与重要性(materiality)","诉前出示门槛为\"重要性\"(materiality，高于旧规\"必要性\")"],
              deadlines:[{label:"出示时点（依案件管理/SAPT指令）",days:null,from:"order",basis:"依案件管理阶段确定",rule:"ROC 2021 O.11 / 指令"}],
              risks:["范围收窄：不再允许\"追查线索\"式扩大请求","诉前出示须证明对\"是否存在可行诉因\"具重要性","特定出示笼统易被驳回"],
              done:["一般出示含\"将依赖\"及\"已知不利\"两类","特定/诉前出示已证明相关性与重要性","已选恰当时点（常并入SAPT）"],
              flags:["以旧discovery思路要求宽泛文件","遗漏\"已知不利文件\"强制类别","诉前出示未达\"重要性\"门槛"],
              ask:["一般出示是否含我方已知不利文件？","特定/诉前出示的重要性如何证明？","是否已通过SAPT统一提出？"],
              source:["ROC 2021 O.11 r.2（一般出示）","O.11 r.3（特定出示）","O.11 r.11（诉前出示）"],
              hq:["决定出示范围与己方暴露风险","核准e-discovery成本"]
            }
          },
          {
            id:"sg_d2", phase:"履行", title:"出示与查阅 / 用途限制", subtitle:"Inspection & Riddick",
            shared:{
              docs:["出示文件清单","特免权主张清单","查阅安排"],
              limits:["按指令时间表出示与查阅","出示文件不得用于本案外用途（O.11 r.10）"],
              deadlines:[{label:"出示与查阅（依指令）",days:null,from:"order",basis:"由案件管理指令确定",rule:"ROC 2021 O.11 r.5-6"}],
              risks:["违反用途限制(Riddick)将担责","误披露特免文件不当然丧失特免(O.11 r.8(2))，但仍须谨慎","持续出示义务——后续发现重要文件须补充"],
              done:["出示清单完整、特免权妥善主张","已遵守用途限制(Riddick)","已建立持续出示机制、审查对方完整性"],
              flags:["特免权主张笼统","未提示用途限制","对方清单明显遗漏却未质疑"],
              ask:["出示是否按指令完成？特免权如何主张？","出示文件用途限制如何遵守？","对方出示是否完整？"],
              source:["ROC 2021 O.11 r.5-6（出示查阅）","O.11 r.8（特免权）","O.11 r.10（用途限制）"],
              hq:["核准特免权主张范围","确认敏感商业文件处理方式"]
            }
          }
        ]
      },

      interim:{
        label:"保全 / 临时救济流程（O.13）",
        nodes:[
          {
            id:"sg_i1", phase:"紧急", title:"起诉前/单方临时救济", subtitle:"Urgent / Ex Parte Relief",
            shared:{
              docs:["临时救济申请 + 支持誓章（O.13 r.1）","损害赔偿承诺 Undertaking as to Damages","（单方申请）说明紧急性与不通知对方理由的誓章"],
              limits:["紧急情形可在原诉签发前申请（O.13 r.1(2)）","单方申请仍须充分坦诚披露(full and frank disclosure，O.13 r.1(5))"],
              deadlines:[{label:"临时令后续正式起诉/回庭（依命令）",days:null,from:"order",basis:"由法院在命令中指定",rule:"ROC 2021 O.13 r.1"}],
              risks:["单方申请须充分坦诚披露，蓄意隐瞒可致申请被驳","须提供损害赔偿承诺，保全错误须赔偿对方","起诉前申请须随后尽快正式起诉"],
              done:["申请附充分支持誓章与损害赔偿承诺","单方申请已做到full and frank disclosure（含不利事实）","已按命令尽快正式起诉/履行回庭义务"],
              flags:["律师未提示损害赔偿承诺的财务敞口","单方申请未充分披露不利事实（事后可被撤销）","对起诉前救济的后续正式起诉期限未跟进"],
              ask:["损害赔偿承诺意味着我方多大潜在赔偿风险？","单方申请是否做到full and frank disclosure？遗漏会怎样？","临时令后正式起诉/回庭的期限是哪天？"],
              source:["ROC 2021 O.13 r.1（临时救济）","O.13 r.1(2)（起诉前）","O.13 r.1(5)（坦诚披露）"],
              hq:["评估保全错误的赔偿风险敞口","核准损害赔偿承诺的财务担保"]
            }
          },
          {
            id:"sg_i2", phase:"财产", title:"冻结令 / 搜查令", subtitle:"Mareva / Anton Piller (O.13)",
            shared:{
              docs:["冻结令申请（Mareva，O.13 r.1(1)）+ 誓章","搜查令申请（Anton Piller，O.13）+ 誓章","（如第三方持有资产）Chabra 冻结申请"],
              limits:["可单方(ex parte)或起诉前申请，须说明紧急性","可申请本地或全球冻结令"],
              deadlines:[{label:"临时令回庭复议（依命令）",days:null,from:"order",basis:"由法院在临时令中指定",rule:"ROC 2021 O.13 r.1"}],
              risks:["冻结令门槛高：须good arguable case + 资产消散真实风险","对第三方(Chabra)须证明其持有被告资产","全球冻结令与境外执行涉及当地承认问题","搜查令程序严格，须独立监督"],
              done:["已具备good arguable case与资产消散风险证据","冻结/搜查令申请符合O.13要件","若全球冻结，已评估境外承认与执行","已就回庭复议做好准备"],
              flags:["律师对冻结令高门槛轻描淡写（易被驳或反索赔）","搜查令未提及独立监督安排","全球冻结未评估境外执行可行性"],
              ask:["冻结令的good arguable case与资产消散风险有何证据？","是否申请全球冻结？境外能否执行？","搜查令是否安排独立监督？","回庭复议日是哪天？需准备什么？"],
              source:["ROC 2021 O.13 r.1（冻结/搜查令）","Civil Law Act s 4(10A)（辅助外国诉讼的临时救济）"],
              hq:["确认被告资产分布与转移风险证据","核准冻结/搜查令的激进策略及其对关系影响","评估境外资产保全的可行性与成本"]
            }
          }
        ]
      }
    }
  },
  th:{
    name:"泰国",
    system:"成文法（大陆法 · 纠问与对抗混合）",
    court:"泰国民事法院（Civil Court）/ 有管辖权的初审法院",
    status:"full",
    note:"⚠ 可靠度提示：依据泰国《民事诉讼法典》(CPC) 及《民商法典》(CCC)，参考 Tilleke、Chambers、Lexology 等英文实务指南，截至 2026 年 1 月。但泰国官方法律语言为泰语、程序术语英译不统一、地方法院惯例差异大，且实务高度依赖法官裁量。本法域内容仅供主干参考，每个节点的具体时限与做法务必经泰国当地律师核实。",
    flows:{

      litigation:{
        label:"民事诉讼主流程",
        nodes:[
          {
            id:"th_n1", phase:"起诉阶段", title:"起诉 / 应诉准备", subtitle:"诉状(Plaint)与传票送达", sub:"service",
            duration:{lo:1,hi:4,unit:"周",note:"起诉/应诉准备。立案后7天内原告须申请送达；法院官员(执达员)送达传票(mai riak)与诉状。首次开庭通常在立案后45-60天。⚠时限以当地律师确认为准。",cum:"起点"},
            roles:{
              plaintiff:{
                docs:["诉状 Plaint（标准法院格式，须用泰文，载明事实、法律依据、请求）","court 立案费缴纳凭证（按争议金额比例，高额封顶）","送达申请（立案后7天内向法院官员申请）","（如外文证据）泰文译本"],
                limits:["立案后 7 天内须正式申请送达传票（CPC 实务）","时效依 CCC（书面合同一般请求权时效须个案确认）——法院不主动援引(CCC 193/29)，但原告仍应在时效内起诉","管辖：被告住所地或诉因发生地法院（CPC s.4(1)）"],
                deadlines:[{label:"申请送达传票期限",days:7,from:"filing",basis:"立案后7天内申请送达(CPC实务)",rule:"泰国 CPC（须当地律师确认）"}],
                risks:["⚠泰国诉状陈述较概括，但仍须涵盖关键事实","所有文件须泰文，外文证据须附泰文译本(IP与国际贸易法院除外)","时效虽法院不主动援引，但勿因此疏忽——被告会抗辩","立案后未及时申请送达，案件可能被搁置"],
                done:["诉状已用泰文按法院格式提交、缴费立案","已在立案后7天内申请送达","外文证据已备泰文译本","管辖法院选择正确（被告住所/诉因地）"],
                flags:["⚠律师对'立案后7天申请送达'的程序未跟进","外文证据未附泰文译本(将不被采纳)","对时效问题未独立核算（依赖'法院不主动援引'是危险的）","诉状关键事实陈述不足"],
                ask:["⚠立案日是哪天？是否已在7天内申请送达？","本案请求权时效如何核算？是否仍在时效内？","管辖法院是否选择正确？","外文证据的泰文译本是否齐备？"],
                source:["泰国 CPC s.4(1)（管辖）","CCC Title VI（时效，s.193/9-193/35）","CCC s.193/29（时效须当事人抗辩）","⚠具体程序须当地律师确认"],
                hq:["确认起诉的商业目标与可执行性（被告资产是否在泰国——外国判决不自动执行）","核准诉讼预算（含泰文翻译成本）","确认是否同时申请临时保全","确认请求权时效无虞"]
              },
              defendant:{
                docs:["收到的传票 mai riak + 诉状副本","送达情况记录（送达方式决定15天/30天答辩期）","答辩状 kham hai gan（须泰文、逐段回应）","内部事实与证据初步盘点"],
                limits:["答辩：境内 personal 送达后 15 天；张贴于被告处所则视为张贴后15天送达、再15天答辩（合计约30天）；境外送达 30 天（CPC s.83 octies）","实务上法院通常允许2-3次答辩延期(凭合理请求)","逾期未答辩，原告须在答辩期满后15天内申请缺席判决"],
                deadlines:[{label:"答辩期限(境内personal送达)",days:15,from:"service",basis:"境内personal送达后15天(CPC s.177)。张贴/境外不同",rule:"泰国 CPC s.177"}],
                risks:["⚠15天答辩期很短(短于所有前述法域)，但法院通常准予延期——务必及时申请","CPC s.177：未明确否认的指控视为自认；须逐段回应，概括否认不足","反诉(fong yaeng)须在答辩中一并提出(同一交易或充分关联)","张贴送达的生效与起算规则复杂，易算错"],
                done:["已准确记录送达方式与日期(决定15/30天起算)","已在15天内提交逐段回应的泰文答辩，或已申请延期","若有反诉，已在答辩中一并提出","已就时效等抗辩(法院不主动援引)主动提出"],
                flags:["⚠律师未提示15天答辩期之短、或未及时申请延期","答辩概括否认而非逐段回应(s.177自认风险)","遗漏在答辩中提出反诉","遗漏主动提出时效抗辩(法院不会代为援引)"],
                ask:["⚠送达方式与日期？答辩15天还是30天？是否需立即申请延期？","答辩是否逐段回应每项指控(避免视为自认)？","是否应提反诉？是否有时效抗辩须主动提出？","本次送达是否合法？"],
                source:["泰国 CPC s.177（答辩/自认）","CPC s.83 octies（境外送达）","CPC s.198-204（缺席判决）","CCC s.193/29（时效抗辩）"],
                hq:["立即确认送达日期与答辩期限（15天很紧）","决策应诉 vs 和解 vs 时效等抗辩的总体策略","核准泰国当地律师委任与费用（须泰文出庭资格）"]
              }
            }
          },
          {
            id:"th_n6", phase:"答辩阶段", title:"答辩 / 反诉", subtitle:"Answer & Counterclaim (CPC s.177)",
            duration:{lo:1,hi:2,unit:"月",note:"答辩/反诉。答辩期15天(境内personal送达)/30天(境外)，实务通常准予延期；反诉须与答辩一并提出。⚠时限以当地律师确认为准。",cum:"立案后约1-2个月"},
            roles:{
              plaintiff:{
                docs:["送达情况记录（决定15/30天答辩期）","对方答辩状副本","（如对方未答辩）缺席判决申请（答辩期满后15天内）"],
                limits:["被告须在答辩期内提交答辩状（境内personal送达15天/境外30天）","被告逾期未答辩，原告须在答辩期满后15天内申请缺席判决（CPC s.198-204）","反诉由被告随答辩提出，原告须对反诉作答"],
                deadlines:[{label:"申请缺席判决期限(被告未答辩)",days:15,from:"order",basis:"答辩期满后15天内申请缺席判决",rule:"泰国 CPC s.198-204（须当地律师确认）"}],
                risks:["⚠被告可能以送达瑕疵抗辩","被告可申请延期答辩，实务常见","缺席判决仍可能因送达瑕疵被撤销"],
                done:["已确认送达方式与答辩期起算日","已跟踪被告是否如期答辩","被告未答辩时已在15天内申请缺席判决"],
                flags:["⚠律师未跟踪答辩期截止日","对送达瑕疵风险未评估","缺席判决申请迟缓"],
                ask:["⚠答辩期截止日是哪天？被告是否已答辩？","是否需申请缺席判决？须在何时前？","被告答辩是否涉及反诉或时效抗辩？"],
                source:["泰国 CPC s.177（答辩）","s.198-204（缺席判决）","⚠须当地律师确认"],
                hq:["跟踪答辩期与缺席判决窗口","评估被告答辩内容对策略的影响"]
              },
              defendant:{
                docs:["答辩状 kham hai gan（泰文，逐段回应）","反诉状（如提出，须与答辩一并）","（如申请延期）延期申请与理由"],
                limits:["答辩期：境内personal送达后15天；境外送达30天（CPC s.83 octies）；张贴送达约30天","⚠CPC s.177：未明确否认的指控视为自认——须逐段回应","反诉须在答辩中一并提出（同一交易或充分关联），逾期受限"],
                deadlines:[{label:"答辩期限(境内personal送达)",days:15,from:"service",basis:"境内personal送达后15天(CPC s.177)",rule:"泰国 CPC s.177"}],
                risks:["⚠15天答辩期很短，务必及时提交或申请延期","概括否认不足，未否认视为自认","遗漏反诉提出时点","未主动提出时效等抗辩（法院不主动援引）"],
                done:["已在15天内提交逐段回应的泰文答辩（或已申请延期）","反诉已在答辩中一并提出","时效等抗辩已主动提出","已保留提交与送达凭证"],
                flags:["⚠律师未提示15天答辩期之短","答辩概括否认（s.177自认风险）","遗漏反诉或时效抗辩"],
                ask:["⚠答辩期截止日是哪天？是否需申请延期？","答辩是否逐段回应？反诉是否已一并提出？","有哪些时效/程序抗辩须主动提出？"],
                source:["泰国 CPC s.177（答辩/自认）","s.198-204（缺席判决）","CCC s.193/29（时效抗辩）"],
                hq:["答辩与反诉策略核准（含和解窗口）","确认当地律师按时限推进"]
              }
            }
          },
          {
            id:"th_n7", phase:"证据阶段", title:"证据准备 / 文件出示", subtitle:"Evidence Prep · No Discovery", sub:"discovery",
            duration:{lo:1,hi:3,unit:"月",note:"证据准备。泰国无 discovery，以书证+证人为核心；对对方持有的'已知特定文件'可凭具体动议申请法院命令出示。⚠无全面披露义务，取证策略须提前设计。",cum:"立案后约1-4个月"},
            shared:{
              docs:["己方书证清单（合同、财务记录、往来函件等，外文附泰文译本）","对特定文件的出示动议（须具体指明文件+正当理由）","法院出示命令（如获准）与对方提交的文件"],
              limits:["⚠泰国无 discovery/无全面证据披露制度","仅可对'已知的特定文件'凭具体动议申请法院命令出示","无'fishing expedition'（探查式取证）"],
              deadlines:[{label:"文件出示动议时点(随审理)",days:null,from:"order",basis:"随争点整理/审理阶段，由法院裁量",rule:"泰国 CPC（须当地律师确认）"}],
              risks:["⚠期待普通法式全面披露会落空","须能具体指明文件，泛泛请求会被驳","关键证据在对方手中且无法指明时取证困难","外文书证未附泰文译本将不被采纳"],
              done:["己方证据已系统收集、译本齐备","已识别对方持有的关键特定文件并具体指明","（如需）已提出有正当理由的出示动议"],
              flags:["⚠律师以 discovery 思路期待全面披露","证据收集被动、未提前设计取证路径","译本遗漏"],
              ask:["⚠关键证据如何取得？对方持有的文件能否具体指明并申请出示？","证据收集路径与时间表？","译本是否齐备？"],
              source:["泰国无 pretrial discovery（Tilleke/实务指南）","CPC（特定文件出示须具体动议）","⚠须当地律师确认"],
              hq:["核准取证策略与证据预算","确认关键证据的固定路径"]
            }
          },
          {
            id:"th_n2", phase:"争点阶段", title:"争点整理 / 审前会议", subtitle:"Settlement of Issues",
            duration:{lo:1,hi:3,unit:"月",note:"争点整理。答辩后双方(在法院协助下)确立'争点清单'(settlement of issues)，法院定审前会议厘清须审理的争点。⚠泰国无discovery，此阶段不含证据开示。",cum:"立案后约2-4个月"},
            shared:{
              docs:["争点清单 Settlement of Issues（双方协商或法院厘定）","（如修改诉状/答辩）修改申请（须在审前会议前至少7天）","拟提交的证据清单与证人名单"],
              limits:["首次/审前开庭通常在立案后 45-60 天（8-10周）","修改诉状或答辩：须在审前会议前至少 7 天提出（CPC 实务）"],
              deadlines:[{label:"争点整理/审前会议时点",days:null,from:"order",basis:"立案后约45-60天，由法院定",rule:"泰国 CPC（须当地律师确认）"}],
              risks:["⚠泰国无 discovery/无证据开示——不能像普通法那样要求对方全面披露文件","须凭具体动议+正当理由，方可要求对方出示'已知特定文件'(无'fishing expedition')","争点未在此阶段厘清，影响后续举证范围","证人须亲自出庭作证"],
              done:["争点清单已厘定、聚焦真正争议","拟用证据与证人已梳理、(如需)已申请法院命令对方出示特定文件","修改诉答(如需)已在审前会议前7天提出"],
              flags:["⚠律师误以为泰国有 discovery、期待对方全面披露","未在争点整理阶段锁定关键争点","对'须具体动议方能取证'的限制不熟"],
              ask:["⚠争点清单是否已厘定？包含哪些争点？","泰国无 discovery，关键文件如何取得？是否需申请法院命令对方出示？","证人名单与证据清单是否齐备？"],
              source:["泰国 CPC（争点整理 settlement of issues）","泰国无 pretrial discovery（Tilleke 指南）","⚠具体程序须当地律师确认"],
              hq:["核准争点策略与举证范围","评估无 discovery 对取证的影响、是否需针对性文件动议","确认证人配合与出庭安排"]
            }
          },
          {
            id:"th_n3", phase:"审理阶段", title:"证据审理 / 证人庭", subtitle:"Witness Examination",
            duration:{lo:6,hi:18,unit:"月",note:"证据审理。证人连续开庭作证(直接/交叉/再询问)，通常立案后18个月内完成证人presentation。⚠泰国以证人庭为中心、无书面证据交换制度。",cum:"立案后约6-18个月"},
            shared:{
              docs:["证人陈述/出庭作证（须本人到庭，泰语进行或经翻译）","书证（合同、财务记录等，外文须附泰文译本）","专家证据（如需，由法院或当事人提出）"],
              limits:["证人presentation通常在立案后 18 个月内完成（依个案排期）","开庭日连续排定（continuing basis）","2023年新规目标：一审 1 年内审结（实务仍常更长）"],
              deadlines:[{label:"证人审理完成(目标，依排期)",days:null,from:"order",basis:"通常立案后18个月内，2023新规目标1年",rule:"泰国 CPC / 2023司法时限规则"}],
              risks:["⚠证人须亲自出庭，书面证言地位有限——与普通法差异大","所有外文书证须泰文译本，否则不被采纳","法官主导庭审、裁量权大","专家证据使用不如普通法广泛"],
              done:["己方证人已准备充分、按排期出庭作证","书证齐备、外文均附泰文译本","已对对方证人有效交叉询问","(如需)专家证据已妥善提出"],
              flags:["⚠律师过度依赖书面证据而轻视证人出庭","外文书证未附泰文译本","证人准备不足、排期拖延","对法官主导的庭审节奏应对不力"],
              ask:["⚠己方关键证人是否准备好出庭？排期如何？","所有书证的泰文译本是否齐备？","对方证人有哪些交叉询问要点？","证人审理预计何时完成？"],
              source:["泰国 CPC（证据与证人审理）","证据须泰文（IP与国际贸易法院除外）","⚠具体程序须当地律师确认"],
              hq:["核准关键证人与专家","评估证人证据强弱","确认翻译与出庭预算"]
            }
          },
          {
            id:"th_n4", phase:"判决阶段", title:"判决", subtitle:"Judgment",
            duration:{lo:1,hi:4,unit:"月",note:"判决。证人审理结束后,法院作出判决。⚠判决以泰文作出；判决利率与迟延利息依CCC(2021年修订后法定利率有调整,须当地律师确认现行值)。",cum:"立案后约12-24个月",cumNote:true},
            shared:{
              docs:["双方结案陈词（如法院要求）","判决书 Judgment（泰文）","判决利息计算（依 CCC 法定利率，2021修订后须核实现值）"],
              limits:["判决在证人审理结束后作出（2023新规目标一审1年内，实务常12-24个月）","判决后上诉期：一般民事 1 个月（自判决之日）"],
              deadlines:[{label:"判决后上诉期(1个月)",days:30,from:"order",basis:"自一审判决之日起1个月(约30天)",rule:"泰国 CPC（上诉期，须当地律师确认）"}],
              risks:["⚠判决泰文作出，外资方须及时取得准确翻译以评估","上诉期仅1个月，较短","判决利息法定利率2021年有修订，勿用旧值","败诉方费用承担通常远低于实际律师费"],
              done:["已取得判决书及准确泰文翻译/解读","已在1个月上诉期内评估是否上诉","判决利息按现行法定利率准确计算","已向总部书面汇报判决结果与影响"],
              flags:["⚠律师汇报笼统、未提供判决要点的准确解读","对1个月上诉期未主动提示","判决利息用了过时的法定利率"],
              ask:["⚠判决结果与理由是什么(请提供准确解读)？","上诉期1个月的最后一天是哪天？","判决利息按现行法定利率是多少？","建议上诉还是执行？"],
              source:["泰国 CPC（判决）","CCC（判决利息/法定利率，2021修订）","⚠上诉期与利率须当地律师确认"],
              hq:["判决结果的商业影响评估","判决后立即决定上诉(1个月内)或执行","确认判决利息的现行法定利率"]
            }
          },
          {
            id:"th_n5", phase:"判决后", title:"上诉 / 执行", subtitle:"Appeal / Enforcement",
            duration:{lo:6,hi:36,unit:"月",note:"上诉/执行。上诉法院6个月至1年、最高法院(经许可)约1年。执行由法律执行厅(LED)进行(查封/扣押/冻结账户)。⚠外国判决不自动执行，须在泰国重新起诉。",cum:"判决后，含上诉可达数年",cumNote:true},
            roles:{
              plaintiff:{
                docs:["（胜诉执行）执行令状申请（向法律执行厅 LED）","（如上诉）上诉状（1个月内）","资产查封/扣押/冻结账户申请"],
                limits:["上诉法院：自一审判决起 1 个月内提起","执行由法律执行厅(LED)实施","胜诉后申请执行令状，时效依 CPC"],
                deadlines:[{label:"上诉期(1个月)",days:30,from:"order",basis:"自一审判决起1个月",rule:"泰国 CPC（须当地律师确认）"}],
                risks:["⚠泰国执行经由 LED，流程与时间须当地律师把握","被告资产须在泰国境内方可执行","外国判决不能直接在泰执行——若你方持外国判决须重新在泰起诉","执行实务中资产查找与变现耗时"],
                done:["已在1个月内决定是否上诉","胜诉后已向 LED 申请执行、选定执行方式","已确认被告在泰资产","若持外国判决，已评估重新诉讼路径"],
                flags:["⚠律师对 LED 执行流程含糊","胜诉后执行迟缓","误以为外国判决可在泰直接执行"],
                ask:["⚠是否上诉？1个月期限的最后一天是哪天？","执行经 LED 如何进行？被告在泰有何资产？","若涉外国判决，能否在泰执行还是须重新起诉？"],
                source:["泰国 CPC（上诉与执行）","法律执行厅 LED（执行机关）","外国判决不自动执行（须重新诉讼）"],
                hq:["决定是否上诉（1个月内）","核准执行策略与 LED 程序代理","评估在泰资产回收可行性"]
              },
              defendant:{
                docs:["（如败诉上诉）上诉状（1个月内）","（如申请暂缓执行）暂缓执行申请 + 担保","判决款项支付安排"],
                limits:["上诉：自判决起 1 个月","暂缓执行通常须提供担保","上诉不当然暂缓执行"],
                deadlines:[{label:"上诉期(1个月)",days:30,from:"order",basis:"自一审判决起1个月",rule:"泰国 CPC（须当地律师确认）"}],
                risks:["⚠上诉期1个月较短","上诉不自动暂缓执行，须申请并通常提供担保","未及时处理可能被 LED 执行查封资产"],
                done:["已在1个月内决定是否上诉","若上诉且需暂缓，已申请并提供担保","若不上诉，已安排判决款项支付","已评估上诉胜算与成本并报总部"],
                flags:["⚠律师未提示1个月上诉期与暂缓执行须担保","对 LED 执行风险预警不足"],
                ask:["⚠是否上诉？1个月期限最后一天是哪天？","是否已申请暂缓执行并提供担保？","上诉胜算与成本评估？"],
                source:["泰国 CPC（上诉与暂缓执行）","法律执行厅 LED"],
                hq:["决定是否上诉及申请暂缓","核准判决款项支付或担保","评估上诉成本效益"]
              }
            }
          }
        ]
      },

      service:{
        label:"送达流程（含跨国）",
        nodes:[
          {
            id:"th_s1", phase:"境内送达", title:"境内送达 — 执达员", subtitle:"Personal / Posting (CPC s.74-79)",
            shared:{
              docs:["传票 mai riak + 诉状副本","送达回证（court 官员/执达员出具）"],
              limits:["personal 送达：交付即生效、被告15天答辩","张贴送达(posting)：张贴于被告处所后第15天视为送达生效，再15天答辩(合计约30天)","其他替代方式(挂号邮寄、公告、经使领馆等)须符合 CPC s.74-79 特定情形"],
              deadlines:[{label:"张贴送达生效(张贴后15天)",days:15,from:"order",basis:"张贴于被告处所后第15天视为送达",rule:"泰国 CPC s.74-79"}],
              risks:["⚠张贴送达的'生效日'与'答辩起算'规则复杂，易算错","送达由法院执达员主导，原告须配合并垫付费用","对法人送达须送达至注册办公地/法定代表"],
              done:["已通过法院执达员完成 personal 或合规替代送达","已准确判定送达生效日(personal即时/张贴第15天)","已取得送达回证"],
              flags:["⚠对张贴送达的生效与答辩起算说不清","送达回证缺失","对法人送达地点不合规"],
              ask:["⚠以何种方式送达？生效日是哪天？答辩从哪天起算？","送达回证是否已取得？","对法人是否送达至正确的注册地/代表？"],
              source:["泰国 CPC s.74-79（送达方式）","⚠具体规则须当地律师确认"],
              hq:["确认被告(含关联实体)准确送达地址","评估送达方式对答辩起算的影响"]
            }
          },
          {
            id:"th_s2", phase:"跨国送达", title:"境外送达", subtitle:"Service Abroad (CPC s.83 octies)",
            shared:{
              docs:["传票 + 诉状（附目标国/泰文译本）","境外送达申请（经外交途径或海牙公约，如适用）"],
              limits:["境外送达：被告境外住所/营业地送达，答辩 30 天（CPC s.83 octies）","须经外交途径或海牙公约(如目标国与泰国均缔约且无排除)"],
              deadlines:[{label:"境外送达后答辩期(30天)",days:30,from:"order",basis:"境外送达后30天答辩(CPC s.83 octies)",rule:"泰国 CPC s.83 octies"}],
              risks:["⚠泰国境外送达多依赖外交途径，耗时长且不确定","海牙公约适用须个案确认目标国与泰国的缔约/保留状况","译本要求严格"],
              done:["已按 CPC s.83 octies 经合规途径(外交/公约)境外送达","已确认目标国送达途径与译本要求","已就境外送达的较长耗时做时间规划"],
              flags:["⚠律师对泰国境外送达途径(外交/公约)把握不清","译本要求未核实","对境外送达耗时预估过于乐观"],
              ask:["⚠境外送达采用何种途径(外交/海牙)？预计耗时？","目标国译本与送达方式要求是什么？","境外被告答辩期(30天)如何起算？"],
              source:["泰国 CPC s.83 octies（境外送达）","海牙公约(如适用，须个案确认)","⚠须当地律师确认"],
              hq:["确认被告所在国及送达途径","评估境外送达对整体时间表的影响","核准译本与送达成本预算"]
            }
          },
          {
            id:"th_s3", phase:"跨国送达", title:"外交 / 领事途径送达", subtitle:"Diplomatic / Consular Service Abroad",
            shared:{
              docs:["传票 + 诉状（泰文及目标国/英文译本）","经外交部/泰国驻外使领馆转递的送达请求"],
              limits:["⚠泰国非《海牙送达公约》缔约国——境外送达通常经外交/领事途径（CPC s.83 octies 及外交部程序）","目标国是否允许泰国法院直接委托当地送达须个案确认","境外送达后答辩30天"],
              deadlines:[{label:"境外送达后答辩期(30天)",days:30,from:"order",basis:"境外送达后30天答辩(CPC s.83 octies)",rule:"泰国 CPC s.83 octies"}],
              risks:["⚠外交/领事途径耗时长、不确定性高","目标国拒绝或缓慢回应常见","译本要求严格（泰文+目标国文）"],
              done:["已确认泰国与目标国之间的送达途径（外交/领事）","已按外交部要求备齐文件与译本","已就送达耗时做预案（含替代送达）"],
              flags:["⚠律师对泰国外交送达流程不熟","误以为适用海牙送达公约","译本未按目标国要求准备"],
              ask:["⚠境外送达经何种途径（外交/领事）？预计耗时？","目标国对送达方式有何要求？","是否可能适用替代送达？"],
              source:["泰国 CPC s.83 octies（境外送达）","外交部/领事程序","⚠海牙送达公约不适用泰国，须当地律师确认"],
              hq:["确认被告所在国及送达途径","评估境外送达对时间表的重大影响","核准译本与送达成本"]
            }
          }
        ]
      },

      discovery:{
        label:"文件取得流程（泰国无 Discovery）",
        nodes:[
          {
            id:"th_d1", phase:"取证", title:"特定文件出示动议", subtitle:"No Discovery · Motion for Specific Documents",
            shared:{
              docs:["要求对方出示特定已知文件的动议（须具体指明文件、说明正当理由）","己方拟提交的书证清单","（如需第三方文件）传票申请"],
              limits:["⚠泰国无 discovery/无证据开示制度——不能要求对方全面披露","只能凭具体动议、就'已知的特定文件'申请法院命令出示","不允许'fishing expedition'(探查式取证)"],
              deadlines:[{label:"文件出示动议时点(随审理)",days:null,from:"order",basis:"随争点整理/审理阶段，由法院裁量",rule:"泰国 CPC（须当地律师确认）"}],
              risks:["⚠期待普通法式全面披露会落空——泰国根本无此制度","须能'具体指明'文件方可申请，泛泛请求会被驳","关键证据若在对方手中且无法具体指明，取证困难","须及早通过其他途径(商业记录、第三方)固定证据"],
              done:["已识别对方持有的关键特定文件并具体指明","已就该等文件提出有正当理由的出示动议","已通过其他合法途径尽量固定证据","不依赖不存在的'discovery'"],
              flags:["⚠律师以普通法 discovery 思路期待对方全面披露","文件请求泛泛、无法具体指明(将被驳)","未及早通过替代途径固定证据"],
              ask:["⚠关键证据在对方手中的，能否具体指明并申请出示？","泰国无 discovery，我方取证策略是什么？","哪些证据须通过第三方或商业记录固定？"],
              source:["泰国无 pretrial discovery（Tilleke / 实务指南）","CPC（特定文件出示须具体动议）","⚠须当地律师确认"],
              hq:["评估无 discovery 对举证的影响","核准替代取证策略与成本","确认关键证据的固定途径"]
            }
          },
          {
            id:"th_d2", phase:"履行", title:"文件出示后：查阅与使用限制", subtitle:"Inspection & Use of Produced Documents",
            shared:{
              docs:["法院出示命令（如获准）","对方提交的文件/副本","（如法院要求）保密或用途限制承诺"],
              limits:["获准出示的文件供本案审理使用，用途受法院裁量限制","法院可对保密文件设定查阅条件","⚠具体规则依个案法院命令，无普通法式'discovery obligations'"],
              deadlines:[{label:"文件提交/查阅期限(依法院命令)",days:null,from:"order",basis:"由法院命令设定",rule:"泰国 CPC（须当地律师确认）"}],
              risks:["⚠对方出示的文件范围与形式由法院命令决定，可能有限","保密信息须及时申请保护","文件使用超出本案范围可能引发后果"],
              done:["已按法院命令取得并整理对方文件","保密文件已申请/遵守查阅限制","已利用文件充实质证与证询要点"],
              flags:["⚠对法院命令的履行期限未跟踪","保密申请遗漏","超出命令范围使用文件"],
              ask:["⚠法院出示命令的范围与期限？","对方提交的文件是否完整？","保密文件如何处理？"],
              source:["泰国 CPC（特定文件出示与法院命令）","⚠须当地律师确认"],
              hq:["评估对方出示文件的证明价值","核准保密处理安排"]
            }
          }
        ]
      },

      interim:{
        label:"保全 / 临时措施流程",
        nodes:[
          {
            id:"th_i1", phase:"紧急", title:"紧急临时措施", subtitle:"Emergency Injunction / Provisional Measures",
            shared:{
              docs:["临时措施申请 + 支持证据（查封/扣押/禁制令）","（紧急）单独的紧急动议 + 紧急性说明","法院要求的担保(security)"],
              limits:["临时措施可在判决前任何时候申请","紧急情形可单独提交紧急动议，法院若认可紧急性会即时单方(ex parte)讯问申请人","⚠泰国无搜查令(search order)——与普通法不同"],
              deadlines:[{label:"紧急措施审查(即时，依法院)",days:null,from:"order",basis:"法院认可紧急性后即时ex parte讯问",rule:"泰国 CPC（临时措施）"}],
              risks:["⚠泰国法院对临时措施很谨慎——除非诉求明显有据且情况紧急，通常不准","须提供担保，措施错误须赔偿被告损失","无搜查令制度","单方申请须充分说明，否则难获准"],
              done:["已就临时措施提供充分支持证据与紧急性说明","已准备法院要求的担保","已就措施错误的赔偿风险评估并报总部"],
              flags:["⚠律师高估泰国法院准予临时措施的可能性","对担保的赔偿风险未提示","误以为泰国有搜查令"],
              ask:["⚠泰国法院准予此临时措施的现实可能性多大？","须提供多少担保？措施错误的赔偿风险？","紧急性如何向法院证明？"],
              source:["泰国 CPC（临时措施/紧急动议）","⚠泰国无搜查令；法院态度谨慎","⚠须当地律师确认"],
              hq:["评估临时措施的现实获准可能与赔偿风险","核准担保的财务安排","确认被告在泰资产以备保全"]
            }
          },
          {
            id:"th_i2", phase:"财产", title:"诉前/诉中财产保全", subtitle:"Seizure / Attachment before Judgment",
            shared:{
              docs:["查封/扣押申请 + 证明被告转移资产风险的证据","担保 security","目标资产清单"],
              limits:["可申请查封、扣押、限制登记、（特定情形）临时拘留/逮捕","法院通常要求担保","须证明有正当理由(如资产转移风险)"],
              deadlines:[{label:"保全审查/担保(依法院)",days:null,from:"order",basis:"由法院裁量，常要求担保",rule:"泰国 CPC（保全措施）"}],
              risks:["⚠法院谨慎，须充分证明被告转移/隐匿资产的真实风险","须提供担保，错误保全须赔偿","对境外资产无效","保全实务高度依赖法官裁量"],
              done:["已证明资产转移风险、目标资产明确","已准备法院要求的担保","已就错误保全的赔偿风险评估"],
              flags:["⚠资产转移风险证据薄弱却申请保全","对担保赔偿风险未提示","试图保全泰国境外资产"],
              ask:["⚠被告转移资产的风险有何证据？目标资产是什么？","须提供多少担保？错误保全赔偿风险？","保全获准的现实可能性？"],
              source:["泰国 CPC（查封/扣押/保全）","⚠须当地律师确认"],
              hq:["确认被告在泰资产与转移风险证据","核准保全担保的财务安排","评估保全对被告关系的影响"]
            }
          }
        ]
      }
    }
  },
  vn:{
    name:"越南",
    system:"成文法（社会主义法系）",
    court:"越南省级人民法院（Provincial People's Court）/ 有管辖权的人民法院",
    status:"full",
    note:"⚠ 可靠度提示：依据越南《2015年民事诉讼法典》(CPC, No.92/2015/QH13) 及《2015年民法典》，参考官方英文译本与 Le&Tran、KenFox、Lexology 等指南，截至 2026 年 1 月。但越南官方法律语言为越南语、地方人民法院实务差异极大、法官裁量与检察院监督并存、外资商事诉讼透明度有限。本法域内容仅供主干参考，每个节点的具体时限与做法务必经越南当地律师核实——'看不透地方实务'本身正是越南诉讼的核心难点。",
    flows:{

      litigation:{
        label:"民事诉讼主流程",
        nodes:[
          {
            id:"vn_n1", phase:"起诉阶段", title:"起诉 / 立案", subtitle:"起诉状(Lawsuit Petition)与受理", sub:"service",
            duration:{lo:2,hi:6,unit:"周",note:"起诉/立案。法院3个工作日内分配法官、5个工作日内审查起诉状、原告7个工作日内预缴费、法院受理后3日内通知被告。⚠时限以当地律师确认为准。",cum:"起点"},
            roles:{
              plaintiff:{
                docs:["起诉状 Lawsuit Petition（越南文，CPC Art.189，载明当事人、请求、证据清单）","证明权益受侵害的书证（CPC 要求起诉时附证据）","预缴法院费凭证（受通知后7个工作日内缴纳）","（如外文证据）越南文公证译本"],
                limits:["法院 3 个工作日内分配法官审查；5 个工作日内决定受理/补正/移送/退回（CPC Art.191）","原告须在收到缴费通知后 7 个工作日内预缴费，法院凭缴费收据受理（Art.195）","合同时效：3 年，自知道或应知权益受侵害起（民法典 2015）"],
                deadlines:[{label:"预缴法院费期限",days:7,from:"filing",basis:"收到缴费通知后7个工作日内(以立案近似锚定)",rule:"越南 CPC Art.195（须当地律师确认）"}],
                risks:["⚠越南要求起诉时即提交证据证明权益受侵害——举证责任在起诉阶段就启动","所有文件须越南文，外文证据须公证译本","时效3年较短，且法院适用不一致——务必尽早起诉","管辖：被告住所地/总部所在省级或区级人民法院（CPC Art.39）"],
                done:["起诉状已用越南文按 Art.189 提交、附初步证据","已在7个工作日内预缴费、取得受理","外文证据已备公证越南文译本","管辖法院选择正确（被告住所/总部地）"],
                flags:["⚠律师未在起诉时附足证明权益受侵害的证据","外文证据未公证翻译","对3年时效未核算（且各地法院适用不一）","管辖层级（省级/区级）判断错误"],
                ask:["⚠起诉状是否已附证明权益受侵害的证据？","本案合同时效（3年）如何核算？是否仍在时效内？","管辖是省级还是区级人民法院？","外文证据的公证越南文译本是否齐备？"],
                source:["越南 CPC Art.189（起诉状）","Art.191/195（受理与缴费）","Art.39（管辖）","民法典2015（合同3年时效）"],
                hq:["确认起诉的商业目标与可执行性（被告资产是否在越南——外国判决须经承认程序）","核准诉讼预算（含公证翻译成本）","确认是否同时申请临时紧急措施","确认请求权时效无虞（3年）"]
              },
              defendant:{
                docs:["收到的法院通知 + 起诉状副本（核对受理与请求）","对原告请求的书面答复 Written Response（CPC Art.199，越南文）","己方证据与反诉材料","内部事实盘点"],
                limits:["被告须自收到法院通知之日起 15 天内提交书面答复（CPC Art.199.1）；可申请延期，须有正当理由","⚠注意：起算点是'收到法院通知'，非送达传票","反诉须在审理准备期内、首次开庭前提出（Art.200）"],
                deadlines:[{label:"书面答复期限",days:15,from:"service",basis:"自收到法院通知起15天(CPC Art.199。以收到通知日锚定)",rule:"越南 CPC Art.199.1"}],
                risks:["⚠15天答复期较短，且从'收到法院通知'起算——须确认准确收到日","被告也可不答复，但丧失早期陈述机会、法院仍按程序推进","反诉须在首次开庭前提出，逾期受限","越南有强制调解程序，须配合"],
                done:["已准确记录收到法院通知的日期（决定15天起算）","已在15天内提交越南文书面答复（或申请延期）","己方证据已在审理准备期内提交","若有反诉，已在首次开庭前提出"],
                flags:["⚠律师未确认'收到法院通知'的准确日期","未在15天内答复也未申请延期","遗漏在首次开庭前提反诉","对强制调解程序应对不力"],
                ask:["⚠收到法院通知是哪天？15天答复期到期日是哪天？","答复是否已逐项回应原告请求？","是否应提反诉？须在何时前提出？","本案是否须经强制调解？"],
                source:["越南 CPC Art.199（书面答复15天）","Art.200（反诉）","Art.205（强制调解）"],
                hq:["立即确认收到法院通知的准确日期（决定15天答复期）","决策应诉 vs 和解 vs 反诉的总体策略","核准越南当地律师委任与费用（须越南语出庭资格）"]
              }
            }
          },
          {
            id:"vn_n5", phase:"答辩阶段", title:"答辩 / 反诉", subtitle:"Written Response & Counterclaim (Art.199-200)",
            duration:{lo:1,hi:2,unit:"月",note:"答辩/反诉。被告自收到法院通知起15天内提交书面答复；反诉须在首次开庭前提出。⚠答复期从'收到法院通知'起算，务必确认准确日期。",cum:"立案后约1-2个月"},
            roles:{
              plaintiff:{
                docs:["被告书面答复副本","（如被告反诉）反诉状副本与对反诉的答辩准备","（被告逾期不答复时）程序推进说明"],
                limits:["被告须在收到法院通知后15天内书面答复（CPC Art.199.1）","被告反诉须在审理准备期内、首次开庭前提出（Art.200）","被告不答复不妨碍法院继续审理"],
                deadlines:[{label:"被告书面答复期限(15天)",days:15,from:"service",basis:"自被告收到法院通知起15天(Art.199.1)",rule:"越南 CPC Art.199.1"}],
                risks:["⚠答复期起算是'收到通知'，确认送达回证很关键","被告可能以未收到通知为由拖延","反诉可能扩大审理范围、延长周期"],
                done:["已确认被告收到通知的准确日期","已跟踪答复期与反诉提出窗口","已评估被告反诉的影响"],
                flags:["⚠对'收到通知'日期不清","对反诉窗口未跟踪","低估反诉对时间表的影响"],
                ask:["⚠被告收到法院通知是哪天？答复期截止？","被告是否已答复？是否提出反诉？","反诉是否成立、对本案有何影响？"],
                source:["越南 CPC Art.199（书面答复）","Art.200（反诉）"],
                hq:["跟踪答复期与反诉窗口","评估被告反诉风险与应对"]
              },
              defendant:{
                docs:["书面答复 Written Response（越南文，逐项回应原告请求）","反诉状（如提出，首次开庭前）","证据与内部事实盘点"],
                limits:["答复期：收到法院通知后15天（CPC Art.199.1），可申请延期（须正当理由）","反诉须在审理准备期内、首次开庭前提出（Art.200）","⚠不答复不阻止程序推进，且丧失早期陈述机会"],
                deadlines:[{label:"书面答复期限",days:15,from:"service",basis:"自收到法院通知起15天(CPC Art.199.1)",rule:"越南 CPC Art.199.1"}],
                risks:["⚠15天答复期短，从'收到通知'起算，须及时","逾期答复可能被拒或影响审理","反诉逾期提出受限","答复须逐项回应，避免被视为承认"],
                done:["已准确记录收到通知日期","已在15天内提交越南文答复（或已申请延期）","反诉已在首次开庭前提出（如策略需要）"],
                flags:["⚠律师未确认收到通知日期","答复逾15天未提交也未申请延期","反诉窗口错过"],
                ask:["⚠收到通知是哪天？答复期截止日？","答复是否逐项回应？","是否应提反诉？何时截止？"],
                source:["越南 CPC Art.199（书面答复）","Art.200（反诉）"],
                hq:["答复与反诉策略核准","确认当地律师按时限推进"]
              }
            }
          },
          {
            id:"vn_n6", phase:"证据阶段", title:"证据提交 / 法院收集与鉴定", subtitle:"Evidence · Court Collection & Appraisal", sub:"discovery",
            duration:{lo:1,hi:3,unit:"月",note:"证据阶段。当事人负举证责任(Art.91)，无法自行取得的关键证据可申请法院收集(Art.97)；需专门知识的争议可申请鉴定(Art.101-106)。⚠越南无 discovery，证据须在审理准备期内提交。",cum:"立案后约1-4个月"},
            shared:{
              docs:["己方证据（Art.91：提供证据的权利与义务）","申请法院收集证据的请求（Art.97，说明无法自取原因）","鉴定申请与鉴定费预付凭证（Art.101-106）"],
              limits:["⚠越南无普通法式 discovery","证据一般在审理准备期内提交（Art.96），逾期可能不被采纳","法院在法定情形可依职权收集证据（Art.97）","鉴定由法院决定是否必要、选任鉴定机构，费用由申请方预付"],
              deadlines:[{label:"证据提交时点(审理准备期内)",days:null,from:"order",basis:"在审理准备期内提交，由法院掌握",rule:"越南 CPC Art.91/96"}],
              risks:["⚠期待对方披露文件会落空","关键证据在对方/第三方手中时，须申请法院收集，成败依法院","鉴定周期可能显著拉长审理时间","外文证据须公证越南文译本"],
              done:["证据已系统收集并在审理准备期内提交","确无法自取的关键证据已申请法院收集","（如需）已提出鉴定申请并预付费用","外文证据已公证翻译"],
              flags:["⚠律师以 discovery 思路期待对方披露","未及时申请法院收集关键证据","证据逾期提交被拒","鉴定必要性评估不足、预算失控"],
              ask:["⚠关键证据在对方/第三方手中，能否申请法院收集？","哪些争议点需要鉴定？周期与费用？","证据是否都在审理准备期内提交？","外文证据的公证译本是否齐备？"],
              source:["越南 CPC Art.91（举证责任）","Art.96（证据提交期）","Art.97（法院收集）","Art.101-106（鉴定）"],
              hq:["核准举证范围与鉴定预算","评估无 discovery 对取证的影响","确认关键证据的取得路径"]
            }
          },
          {
            id:"vn_n2", phase:"审理准备", title:"审理准备 / 强制调解", subtitle:"Trial Preparation + Mediation",
            duration:{lo:2,hi:4,unit:"月",note:"审理准备。商事案件准备期2个月(可延长1个月)，民事4个月(可延长2个月)。⚠期内法院组织强制调解(通常至少两次)、收集证据、确定争点。实务常超期。",cum:"立案后约2-5个月"},
            shared:{
              docs:["证据与文件提交（CPC 规定当事人有提供证据的权利和义务）","调解会议记录 Mediation Minutes（强制调解，Art.205-211）","（如调解成功）和解协议 + 法院确认决定","争点与证据清单"],
              limits:["审理准备期：商事 2 个月（可延长 1 个月）；民事 4 个月（可延长 2 个月）（CPC Art.203）","⚠强制调解：审理准备期内法院须组织调解（除法定不可调解情形），通常至少两次","调解成功后 7 天内当事人不改变意见，法官作出确认决定"],
              deadlines:[{label:"商事案件审理准备期(2个月,可延长1个月)",days:null,from:"order",basis:"自受理起2个月(商事)，可延长1个月。由法院掌握",rule:"越南 CPC Art.203"}],
              risks:["⚠越南调解是强制审前程序，不配合可能不利——与普通法'自愿ADR'不同","当事人负举证责任，但法院在特定情形可依职权收集证据","审理准备期实务常被延长（法院负荷、送达、鉴定等）","检察院(Procuracy)在特定案件监督程序"],
              done:["证据已在审理准备期内充分提交","已配合强制调解程序(出席、有授权)","争点已厘清","若调解成功，和解协议已经法院确认"],
              flags:["⚠律师轻视强制调解或未派有授权代表出席","该提交的证据未在准备期内提交","对审理准备期被延长缺乏预期","忽视检察院监督的影响"],
              ask:["⚠强制调解何时进行？我方出席与授权安排如何？","己方证据是否已在审理准备期内提交？","争点是否已厘清？","审理准备期预计何时结束（含可能的延长）？"],
              source:["越南 CPC Art.203（审理准备期）","Art.205-211（强制调解）","Art.91（举证责任）","Art.97（法院收集证据）"],
              hq:["核准和解授权额度与调解策略（强制调解须认真对待）","核准举证范围与证据预算","评估检察院监督对案件的影响"]
            }
          },
          {
            id:"vn_n7", phase:"审前阶段", title:"庭前准备 / 开庭通知", subtitle:"Pre-Hearing · Notice & Attendance",
            duration:{lo:2,hi:6,unit:"周",note:"庭前准备。审理准备期结束后约1个月内开庭（Art.203），法院发出开庭通知；当事人、证人、鉴定人出庭安排在此阶段落实。⚠缺席规则与开庭通知时限须当地律师确认。",cum:"立案后约2-5个月"},
            shared:{
              docs:["开庭通知（法院发出）","出庭安排（当事人/代理人/证人/翻译/鉴定人）","（如申请）延期开庭或证人传唤申请"],
              limits:["开庭通常在审理准备期结束后约1个月内（Art.203）","⚠当事人须按时出庭；无正当理由缺席可能被缺席审理（原告缺席可视为撤诉、被告缺席可缺席判决）——具体规则须当地律师确认","证人/鉴定人出庭由法院传唤"],
              deadlines:[{label:"开庭时点(准备期后约1个月)",days:null,from:"order",basis:"审理准备期决定后约1个月内开庭",rule:"越南 CPC Art.203"}],
              risks:["⚠缺席后果严重（原告撤诉/被告缺席判决）——出庭安排须万无一失","开庭通知时限与延期规则实务有差异","证人未到庭可能影响举证"],
              done:["已收到并确认开庭通知","当事人/代理人/证人出庭安排已落实","（如需）延期或传唤申请已提出"],
              flags:["⚠出庭安排未落实、风险敞口","对开庭通知与缺席规则不清","证人出庭未确认"],
              ask:["⚠开庭日期是否已定？出庭要求是什么？","缺席的后果是什么？","证人/鉴定人如何出庭？"],
              source:["越南 CPC Art.203（开庭时点）","CPC 开庭程序（通知、出庭、缺席规则）须当地律师确认"],
              hq:["核准出庭与授权安排（含代理）","确认关键证人出庭","评估缺席风险并制定预案"]
            }
          },
          {
            id:"vn_n3", phase:"审理阶段", title:"一审开庭 / 判决", subtitle:"First-Instance Trial & Judgment",
            duration:{lo:1,hi:4,unit:"月",note:"一审开庭与判决。审理准备期满后约1个月内开庭。⚠庭审公开(商业秘密可能因此暴露)、检察院出席特定案件、法官主导。判决以越南文作出。实务上一审整体常达1年以上。",cum:"立案后约6-15个月",cumNote:true},
            shared:{
              docs:["开庭通知与出庭","证人/当事人陈述、书证、鉴定结论","一审判决书 First-Instance Judgment（越南文）","判决利息计算（依民法典法定利率）"],
              limits:["开庭：审理准备期决定开庭后约 1 个月内召开（CPC Art.203）","判决在庭审后作出","⚠庭审原则上公开——商业秘密可能暴露"],
              deadlines:[{label:"开庭时点(准备期后约1个月)",days:null,from:"order",basis:"审理准备期决定后约1个月内开庭",rule:"越南 CPC Art.203"}],
              risks:["⚠庭审公开可能暴露商业秘密——外资方须预先评估","越南文判决，外资方须及时准确解读","检察院在特定案件参与并可抗诉","法官裁量权大、地方差异显著"],
              done:["已准备开庭、证人证据齐备","已就庭审公开对商业秘密的影响做防范","已取得判决书及准确越南文解读","判决利息按法定利率准确计算"],
              flags:["⚠律师未提示庭审公开对商业秘密的风险","判决解读笼统、不准确","对检察院抗诉的可能性未评估"],
              ask:["⚠庭审公开，是否有商业秘密暴露风险？如何防范？","判决结果与理由是什么（请提供准确解读）？","检察院是否参与？有无抗诉风险？","判决利息按法定利率是多少？"],
              source:["越南 CPC Art.203（开庭）","Art.15（庭审公开原则）","Art.21（检察院监督）","民法典（判决利息）"],
              hq:["庭审策略与出庭安排核准","评估庭审公开对商业秘密的影响","判决后立即决定上诉(15天内)或执行"]
            }
          },
          {
            id:"vn_n4", phase:"判决后", title:"上诉 / 执行", subtitle:"Appeal / Enforcement",
            duration:{lo:6,hi:30,unit:"月",note:"上诉/执行。上诉15天内提起，上诉审由上级法院进行。执行经民事判决执行机关(Civil Judgment Enforcement Agency)。⚠外国判决/仲裁裁决须经越南法院承认程序方可执行(申请期3年)。",cum:"判决后，含上诉可达数年",cumNote:true},
            roles:{
              plaintiff:{
                docs:["（胜诉执行）执行申请（向民事判决执行机关）","（如上诉）上诉状（15天内，CPC Art.273）","资产查封/冻结申请"],
                limits:["上诉：自判决宣告之日起 15 天（缺席则自收到/公示判决起算）（CPC Art.273）","执行经民事判决执行机关（依《民事判决执行法》）","外国判决/裁决承认申请：自生效起 3 年内"],
                deadlines:[{label:"上诉期(15天)",days:15,from:"order",basis:"自一审判决宣告起15天(CPC Art.273)",rule:"越南 CPC Art.273"}],
                risks:["⚠上诉期仅15天，很短","执行经执行机关，实务效率与地方因素影响大","被告资产须在越南境内方可直接执行","⚠你方若持外国判决/仲裁裁决，须先经越南法院承认程序(可能以'违反越南法基本原则'为由拒绝)"],
                done:["已在15天内决定是否上诉","胜诉后已向执行机关申请执行","已确认被告在越南资产","若持外国判决/裁决，已在3年内申请承认与执行"],
                flags:["⚠律师对15天上诉期未主动提示","执行迟缓、未说明执行机关流程","误以为外国判决可在越南直接执行"],
                ask:["⚠是否上诉？15天期限最后一天是哪天？","执行经执行机关如何进行？被告在越南有何资产？","若涉外国判决/仲裁裁决，承认程序如何？耗时多久？","判决利息累计多少？"],
                source:["越南 CPC Art.273（上诉15天）","《民事判决执行法》","CPC Art.451-463（外国判决/裁决承认与执行）"],
                hq:["决定是否上诉（15天内）","核准执行策略与执行机关程序代理","评估在越南资产回收可行性"]
              },
              defendant:{
                docs:["（如败诉上诉）上诉状（15天内）","（如申请暂缓执行）相关申请","判决款项支付安排"],
                limits:["上诉：自判决宣告起 15 天（CPC Art.273）","暂缓执行依《民事判决执行法》相关规定"],
                deadlines:[{label:"上诉期(15天)",days:15,from:"order",basis:"自一审判决宣告起15天",rule:"越南 CPC Art.273"}],
                risks:["⚠15天上诉期很短","上诉处理与暂缓执行规则须当地律师把握","未及时处理可能被执行机关查封资产","检察院亦可能抗诉（独立于当事人上诉）"],
                done:["已在15天内决定是否上诉","若需暂缓执行，已按规定申请","若不上诉，已安排判决款项支付","已评估上诉胜算与成本并报总部"],
                flags:["⚠律师未提示15天上诉期与执行风险","对暂缓执行规则不清","忽视检察院抗诉的独立可能"],
                ask:["⚠是否上诉？15天期限最后一天是哪天？","是否可申请暂缓执行？","上诉胜算与成本评估？检察院是否可能抗诉？"],
                source:["越南 CPC Art.273（上诉）","《民事判决执行法》（执行与暂缓）"],
                hq:["决定是否上诉（15天内）","核准判决款项支付或担保安排","评估上诉成本效益"]
              }
            }
          }
        ]
      },

      service:{
        label:"送达 / 通知流程（含跨国）",
        nodes:[
          {
            id:"vn_s1", phase:"境内通知", title:"境内法院文书送达", subtitle:"Service of Court Documents (CPC Art.170-181)",
            shared:{
              docs:["法院通知/传票/起诉状副本（由法院负责送达，CPC Art.22）","送达回证"],
              limits:["⚠法院负责送达、转交、通知判决传票等文书（CPC Art.22）——与普通法当事人送达不同","送达方式含直接送达、经他人转交、张贴公告、大众媒体通知等（Art.177-179）","被告答复期自'收到法院通知'起算15天"],
              deadlines:[{label:"答复期起算(收到通知后15天)",days:15,from:"order",basis:"被告自收到法院通知起15天答复",rule:"越南 CPC Art.199"}],
              risks:["⚠送达由法院主导，但实务中送达延误常见、影响整体进度","张贴/公告送达的生效规则须个案确认","对法人送达至总部/法定代表","送达瑕疵可能成为上诉理由"],
              done:["法院已完成对被告的合规送达/通知","已确认被告'收到通知'的日期(决定答复期)","送达回证完备"],
              flags:["⚠送达延误未被跟踪、拖累进度","对'收到通知'日期不清(影响答复期)","对法人送达对象不合规"],
              ask:["⚠法院是否已完成对被告送达？被告何时收到通知？","送达方式是什么？是否合规？","对法人是否送达至正确的总部/代表？"],
              source:["越南 CPC Art.22（法院负责送达）","Art.170-181（送达方式与生效）"],
              hq:["确认被告（含关联实体）准确地址","评估送达延误对整体时间表的影响"]
            }
          },
          {
            id:"vn_s2", phase:"跨国送达", title:"涉外送达", subtitle:"Service Abroad (CPC Art.474-479)",
            shared:{
              docs:["法院文书 + 越南文及目标国文译本","涉外送达请求（经司法协助条约/外交途径/海牙公约，如适用）"],
              limits:["涉外送达经司法互助条约、外交途径（CPC Art.474）","⚠越南非《海牙送达公约》缔约国——涉外送达主要经双边司法协助条约或外交途径（见 vn_s3），具体缔约状况须个案核实","涉外送达耗时长，常显著延长审理准备期"],
              deadlines:[{label:"涉外送达耗时(数月，依途径)",days:null,from:"order",basis:"经条约/外交/公约途径，因国而异",rule:"越南 CPC Art.474-479"}],
              risks:["⚠涉外送达途径复杂、耗时不确定，是涉外案件主要拖延点","译本要求严格（越南文）","目标国对送达方式的保留须确认","送达不成可能导致程序停滞"],
              done:["已按 CPC Art.474 经合规途径（条约/外交/公约）涉外送达","已备越南文及目标国文译本","已就涉外送达的较长耗时做时间规划"],
              flags:["⚠律师对越南涉外送达途径把握不清","译本要求未核实","对涉外送达耗时预估过于乐观"],
              ask:["⚠涉外送达采用何种途径？预计耗时多久？","目标国译本与送达要求是什么？","涉外送达是否会导致程序停滞？如何应对？"],
              source:["越南 CPC Art.474-479（涉外送达）","⚠越南非海牙送达公约缔约国（须当地律师确认）"],
              hq:["确认被告所在国及送达途径","评估涉外送达对整体时间表的重大影响","核准译本与送达成本预算"]
            }
          },
          {
            id:"vn_s3", phase:"跨国送达", title:"司法协助条约 / 外交途径送达", subtitle:"MLAT / Diplomatic Service Abroad (Art.474-477)",
            shared:{
              docs:["法院文书（越南文 + 目标国文译本）","经司法协助条约或外交途径的送达请求（由司法部/外交部转递）"],
              limits:["⚠越南非《海牙送达公约》缔约国——涉外送达主要经双边司法协助条约或外交途径（CPC Art.474-477）","目标国与越南之间有无司法协助条约须个案确认","涉外送达耗时长，常显著延长审理准备期"],
              deadlines:[{label:"涉外送达耗时(数月，依途径)",days:null,from:"order",basis:"经条约/外交途径，因国而异",rule:"越南 CPC Art.474-477"}],
              risks:["⚠涉外送达是涉外案件主要拖延点","双边条约范围与保留须个案核实","译本要求严格（越南文+目标国文）","送达不成可能导致程序停滞"],
              done:["已确认越南与目标国之间的司法协助/外交途径","已备齐文件与双语译本","已就送达耗时做预案"],
              flags:["⚠律师对越南涉外送达途径不熟","误以为适用海牙送达公约","译本未按目标国要求准备"],
              ask:["⚠涉外送达经何种途径（条约/外交）？预计耗时？","目标国要求与保留是什么？","送达不成的替代方案？"],
              source:["越南 CPC Art.474-477（涉外送达）","双边司法协助条约（须个案确认）","⚠越南非海牙送达公约缔约国（须当地律师确认）"],
              hq:["确认被告所在国及送达途径","评估涉外送达对时间表的重大影响","核准译本与送达成本"]
            }
          }
        ]
      },

      discovery:{
        label:"证据流程（越南无 Discovery）",
        nodes:[
          {
            id:"vn_d1", phase:"举证", title:"当事人举证 / 申请法院收集", subtitle:"Burden of Proof · Court Collection",
            shared:{
              docs:["己方证据（CPC Art.91：当事人有提供证据的权利和义务）","（无法自行取得时）申请法院收集证据的请求（Art.97）","（如需鉴定）鉴定申请"],
              limits:["⚠越南无普通法式 discovery——当事人各自负举证责任(Art.91)","当事人确无法自行收集的证据，可申请法院收集(Art.97)，法院在特定情形依职权收集","起诉时即须提交初步证据"],
              deadlines:[{label:"举证时点(审理准备期内)",days:null,from:"order",basis:"在审理准备期内提交，由法院掌握",rule:"越南 CPC Art.91/96"}],
              risks:["⚠期待对方披露文件会落空——越南无 discovery","关键证据在对方或第三方手中时，须申请法院收集(成败依法院)","越南文译本与公证要求","证据须在审理准备期内提交，逾期受限"],
              done:["己方证据已收集并在审理准备期内提交","确无法自取的关键证据已申请法院收集","外文证据已公证翻译","不依赖不存在的'discovery'"],
              flags:["⚠律师以普通法 discovery 思路期待对方披露","该申请法院收集证据时未申请","证据逾审理准备期提交"],
              ask:["⚠关键证据若在对方/第三方手中，能否申请法院收集？","越南无 discovery，我方举证策略是什么？","哪些证据须公证翻译？是否在准备期内提交？"],
              source:["越南 CPC Art.91（举证责任）","Art.97（法院收集证据）","Art.96（证据提交期）"],
              hq:["评估无 discovery 对举证的影响","核准证据收集与鉴定预算","确认关键证据的取得途径（含申请法院收集）"]
            }
          },
          {
            id:"vn_d2", phase:"举证", title:"鉴定 / 专家意见", subtitle:"Appraisal & Expert Opinion (Art.101-106)",
            shared:{
              docs:["鉴定申请（说明需专门知识认定的争点）","鉴定机构选任与委托文件","鉴定费预付凭证","鉴定结论（供庭审质证）"],
              limits:["⚠鉴定须经法院决定是否必要，非自动权利","鉴定机构/人员由法院依法选任或经协商确定","鉴定费用由申请方预付，最终按裁判结果分担","鉴定结论在庭审中质证，法院可依职权复核"],
              deadlines:[{label:"鉴定周期(依机构与复杂程度)",days:null,from:"order",basis:"由法院与鉴定机构掌握，常数月",rule:"越南 CPC Art.101-106（须当地律师确认）"}],
              risks:["⚠鉴定周期常显著拉长审理时间","鉴定机构选择影响结论可靠性","费用预付与分担规则须当地律师把握","鉴定结论不利时如何应对（补充鉴定/质证）"],
              done:["已评估哪些争点确需鉴定","鉴定申请与费用安排已落实","已准备对鉴定结论的质证意见"],
              flags:["⚠该鉴定未鉴定、导致争议悬而未决","鉴定预算/周期估计不足","对鉴定结论质证准备不足"],
              ask:["⚠哪些争点需要鉴定？法院是否同意？","鉴定机构如何选任？周期与费用？","鉴定结论不利时有何应对？"],
              source:["越南 CPC Art.101-106（检查与鉴定）","⚠具体程序须当地律师确认"],
              hq:["核准鉴定必要性、机构与预算","评估鉴定对时间表的影响"]
            }
          }
        ]
      },

      interim:{
        label:"临时紧急措施流程",
        nodes:[
          {
            id:"vn_i1", phase:"紧急", title:"临时紧急措施", subtitle:"Provisional Emergency Measures (CPC Art.111-142)",
            shared:{
              docs:["临时紧急措施申请（可在起诉同时或诉讼中提出，CPC Art.111）","担保 security（法院通常要求，IP案为货值20%或至少2000万越南盾）","支持申请的证据（紧急性、必要性）"],
              limits:["可在起诉时或诉讼过程中申请（CPC Art.111）；紧急情形可在起诉同时申请","措施类型含查封、冻结账户、禁止/强制特定行为等（Art.114 列举十余种）","⚠申请人通常须提供担保，措施错误须赔偿"],
              deadlines:[{label:"紧急措施审查(紧急约48小时/一般3日内)",days:null,from:"order",basis:"紧急申请约48小时内、一般受理后3个工作日内裁定",rule:"越南 CPC Art.111-133"}],
              risks:["⚠须提供担保（如IP案货值20%或至少2000万盾），错误措施须赔偿对方损失","须证明紧急性与必要性，门槛由法院掌握","对境外资产无效","法院裁量与地方差异显著"],
              done:["已就临时措施提供紧急性与必要性证据","已准备法院要求的担保","已就措施错误的赔偿风险评估并报总部"],
              flags:["⚠律师未提示担保金额与赔偿风险","紧急性/必要性论证薄弱","误以为可保全越南境外资产"],
              ask:["⚠申请此措施须提供多少担保？措施错误的赔偿风险多大？","紧急性与必要性如何向法院证明？","措施获准的现实可能性？被告在越资产是什么？"],
              source:["越南 CPC Art.111（申请时点）","Art.114（措施类型）","Art.136（担保）","越南IP法 Art.206（IP案担保20%）"],
              hq:["评估临时措施的现实获准可能与担保/赔偿风险","核准担保的财务安排","确认被告在越南资产以备保全"]
            }
          },
          {
            id:"vn_i2", phase:"财产", title:"财产保全（查封 / 冻结账户）", subtitle:"Attachment · Freezing (Art.114-121)",
            shared:{
              docs:["保全申请（指明具体措施与标的）","保全范围与金额对应说明（不得超请求额）","担保 security（法院通常要求）"],
              limits:["⚠临时紧急措施含查封、扣押、冻结账户存款等（Art.114 列举）","保全限于请求金额范围，不得超保全","申请人通常须提供担保，措施错误须赔偿（Art.136）"],
              deadlines:[{label:"保全审查/担保(依法院)",days:null,from:"order",basis:"紧急约48小时内、一般3个工作日内裁定(Art.111-133)",rule:"越南 CPC Art.111-133"}],
              risks:["⚠须证明紧急性/必要性及资产转移风险","担保金额与赔偿风险须评估","对境外资产无效","保全措施针对第三人财产可能被拒"],
              done:["已明确目标财产与保全措施","已就紧急性/必要性及转移风险举证","已准备担保并评估赔偿风险"],
              flags:["⚠保全申请泛泛、措施与标的不清","转移风险证据薄弱","担保赔偿风险未提示"],
              ask:["⚠目标财产是什么？主张何种保全措施？","须提供多少担保？错误保全的赔偿风险？","获准的现实可能性？"],
              source:["越南 CPC Art.114（措施类型）","Art.136（担保）","⚠保全范围与担保须当地律师确认"],
              hq:["确认被告在越南的资产线索","核准保全担保与赔偿风险评估","评估保全的对手关系影响"]
            }
          }
        ]
      }
    }
  }
};

const FLOW_ORDER = ["litigation","service","discovery","interim"];
const PHASE_COLORS = {
  "起诉阶段":"c-blue","答辩阶段":"c-blue","证据阶段":"c-teal","审前阶段":"c-teal",
  "审判阶段":"c-purple","判决后":"c-purple","境内送达":"c-coral","跨国送达":"c-coral",
  "申请":"c-teal","履行":"c-teal","紧急":"c-amber","财产":"c-amber"
};

/* NSW 公共假日（2026，用于算期 r 1.11(4) 末日顺延；可由后台维护） */
const NSW_HOLIDAYS_2026 = ["2026-01-01","2026-01-26","2026-04-03","2026-04-04","2026-04-06","2026-04-25","2026-06-08","2026-10-05","2026-12-25","2026-12-26","2026-12-28"];

/* 全案进度沙盘配置：基于送达日，各阶段预期"应进入"的累计月数区间（NSW商事实务惯例，非法定）。
   用于在时间轴上叠加"预期进度带"，并判断"实际已过X月却仍停在某阶段"是否偏慢。 */
const CASE_SANDBOX = {
 nsw: {
  basis: "service",   // 以送达日为锚点
  note: "下列为 NSW 最高法院商事/衡平案件的实务惯例耗时区间，非法定期限，仅供判断律师报告进度是否合理。复杂、电子开示量大或多方案件会显著延长。",
  stages: [
    { node:"n2", label:"答辩/争点形成", fromMonth:0,  toMonth:2  },
    { node:"n3", label:"证据开示",       fromMonth:3,  toMonth:8  },
    { node:"n4", label:"证据交换",       fromMonth:6,  toMonth:12 },
    { node:"n5", label:"审前/调解",      fromMonth:9,  toMonth:14 },
    { node:"n6", label:"庭审/判决",      fromMonth:12, toMonth:24 }
  ],
  totalLo: 12, totalHi: 24
 },
 sg: {
  basis: "service",
  note: "下列为新加坡高等法院总民事庭商事案件在 ROC 2021 下的实务惯例耗时区间，非法定期限。改革后矛头直指加速审理，商事案件常可在送达后6–9个月排上审理；复杂或电子证据量大者会延长。",
  stages: [
    { node:"sg_n2", label:"答辩/争点+首次CC", fromMonth:0,  toMonth:2  },
    { node:"sg_n3", label:"文件出示",          fromMonth:2,  toMonth:6  },
    { node:"sg_n4", label:"AEIC/SAPT",          fromMonth:4,  toMonth:8  },
    { node:"sg_n5", label:"审前/调解",          fromMonth:6,  toMonth:9  },
    { node:"sg_n6", label:"庭审/判决",          fromMonth:6,  toMonth:15 }
  ],
  totalLo: 9, totalHi: 18 },
 ca: {
  basis: "service",
  note: "下列为加州高等法院无限管辖民事(商事合同)案件的实务惯例耗时区间，非法定。加州'快审'(Trial Court Delay Reduction Act)要求一般民事2年内开审；强制 discovery 繁复，是主要耗时来源。复杂或多方案件会延长。",
  stages: [
    { node:"ca_n2", label:"答辩/异议",      fromMonth:0,  toMonth:3  },
    { node:"ca_n3", label:"强制Discovery",  fromMonth:3,  toMonth:14 },
    { node:"ca_n4", label:"专家交换",        fromMonth:10, toMonth:18 },
    { node:"ca_n5", label:"CMC/MSJ",         fromMonth:4,  toMonth:18 },
    { node:"ca_n6", label:"庭审/判决",       fromMonth:12, toMonth:24 }
  ],
  totalLo: 12, totalHi: 24 },
 ny: {
  basis: "service",
  note: "下列为纽约州最高法院商事庭(Commercial Division)商事合同案件的实务惯例耗时区间，非法定。disclosure(尤其 e-discovery)与动议实践是主要耗时来源；商事庭虽有加速目标，复杂案件仍常达2年以上。",
  stages: [
    { node:"ny_n2", label:"答辩/动议",      fromMonth:0,  toMonth:3  },
    { node:"ny_n3", label:"Disclosure",     fromMonth:3,  toMonth:16 },
    { node:"ny_n4", label:"专家/Note of Issue", fromMonth:12, toMonth:20 },
    { node:"ny_n5", label:"简易判决/ADR",   fromMonth:14, toMonth:24 },
    { node:"ny_n6", label:"庭审/判决",       fromMonth:18, toMonth:30 }
  ],
  totalLo: 18, totalHi: 30 },
 th: {
  basis: "filing",
  note: "⚠下列为泰国民事/商事案件的实务惯例耗时区间，非法定、非精确，且地方法院差异大、法官裁量影响显著。2023年司法时限规则目标一审1年内，但复杂商事案件含上诉常达3-5年。务必经当地律师按个案校准。",
  stages: [
    { node:"th_n2", label:"争点整理",   fromMonth:1,  toMonth:4  },
    { node:"th_n3", label:"证人审理",   fromMonth:4,  toMonth:18 },
    { node:"th_n4", label:"判决",       fromMonth:12, toMonth:24 }
  ],
  totalLo: 12, totalHi: 24
 },
 vn: {
  basis: "filing",
  note: "⚠下列为越南商事案件的实务惯例耗时区间，非法定、非精确。CPC定商事审理准备期2个月(可延长1个月)，但实务因法院负荷、送达、鉴定、强制调解等常显著超期，一审整体常达1年以上、复杂案件更久。务必经当地律师按个案校准。",
  stages: [
    { node:"vn_n2", label:"审理准备/调解", fromMonth:1,  toMonth:6  },
    { node:"vn_n3", label:"开庭/判决",     fromMonth:6,  toMonth:15 }
  ],
  totalLo: 8, totalHi: 18
 }
};

/* 新加坡公共假日（2026，用于算期末日顺延；可由后台维护） */
const SG_HOLIDAYS_2026 = ["2026-01-01","2026-02-17","2026-02-18","2026-04-03","2026-05-01","2026-05-31","2026-06-01","2026-08-09","2026-08-10","2026-11-08","2026-12-25","2026-03-21"];


/* 加州法院假日（2026，用于CCP 12a末日顺延；可由后台维护） */
const CA_HOLIDAYS_2026 = ["2026-01-01","2026-01-19","2026-02-16","2026-03-31","2026-05-25","2026-06-19","2026-07-03","2026-09-07","2026-11-11","2026-11-26","2026-11-27","2026-12-25"];


/* 纽约州法院假日（2026，用于CPLR 2103末日顺延；可由后台维护） */
const NY_HOLIDAYS_2026 = ["2026-01-01","2026-01-19","2026-02-12","2026-02-16","2026-05-25","2026-06-19","2026-07-03","2026-09-07","2026-10-12","2026-11-11","2026-11-26","2026-12-25"];


/* 泰国/越南公共假日（2026，简化版，仅供算期末日顺延参考；务必由后台按当地官方公历维护） */
const TH_HOLIDAYS_2026 = ["2026-01-01","2026-02-17","2026-04-06","2026-04-13","2026-04-14","2026-04-15","2026-05-01","2026-05-04","2026-06-03","2026-07-28","2026-08-12","2026-10-13","2026-10-23","2026-12-07","2026-12-10","2026-12-31"];
const VN_HOLIDAYS_2026 = ["2026-01-01","2026-02-16","2026-02-17","2026-02-18","2026-02-19","2026-02-20","2026-04-26","2026-04-30","2026-05-01","2026-09-02"];

/* 各法域算期配置：shortMax = "短期间"上限(≤此天数则排除非开庭日)；holidays = 假日表 */
const RECKONING = {
  nsw: { shortMax:5, holidays: (typeof NSW_HOLIDAYS_2026!=="undefined"?NSW_HOLIDAYS_2026:[]), rule:"UCPR r 1.11" },
  sg:  { shortMax:6, holidays: SG_HOLIDAYS_2026, rule:"ROC 2021 O.3 r.2" },
  ca:  { shortMax:0, holidays: CA_HOLIDAYS_2026, rule:"CCP 12a（末日顺延）" },
  ny:  { shortMax:0, holidays: NY_HOLIDAYS_2026, rule:"CPLR 2103（末日顺延）" },
  th:  { shortMax:0, holidays: TH_HOLIDAYS_2026, rule:"泰国 CPC（末日顺延，须当地律师确认）" },
  vn:  { shortMax:0, holidays: VN_HOLIDAYS_2026, rule:"越南 CPC（末日顺延，须当地律师确认）" }
};
