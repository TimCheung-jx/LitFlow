import { useConsole } from "../ConsoleContext";
import { getJurisdictions, getJurisdiction, FLOW_ORDER } from "../dataSource";

const FLOW_LABELS: Record<string, string> = {
  litigation: "民事诉讼主流程",
  service: "送达流程",
  discovery: "证据开示流程",
  interim: "保全 / 临时措施",
};

// 圆点 = 内容完整度（四个流程齐全且有节点），与可靠度(caution/full)无关
function isComplete(j: { flows: { code: string; nodes: unknown[] }[] }): boolean {
  return FLOW_ORDER.every((fc) => {
    const f = j.flows.find((fl) => fl.code === fc);
    return !!f && f.nodes.length > 0;
  });
}

export function Rail() {
  const c = useConsole();
  const jurisdictions = getJurisdictions();
  const current = getJurisdiction(c.jurCode);

  return (
    <nav className="rail">
      <div className="rail-sec">
        <div className="rail-h">法域 Jurisdiction</div>
        <div>
          {jurisdictions.map((j) => (
            <button
              key={j.code}
              className={"jur" + (j.code === c.jurCode ? " on" : "")}
              onClick={() => c.selectJurisdiction(j.code)}
            >
              {j.name}
              <span className="sys">{j.system}</span>
              <span
                className={"dot " + (isComplete(j) ? "full" : "stub")}
                title={isComplete(j) ? "内容完整" : "内容待补全"}
              />
            </button>
          ))}
        </div>
      </div>

      <div className="rail-sec">
        <div className="rail-h">程序流程 Flow</div>
        <div>
          {FLOW_ORDER.map((code) => {
            const f = current?.flows.find((fl) => fl.code === code);
            if (!f) {
              return (
                <button key={code} className="flowbtn" disabled>
                  {FLOW_LABELS[code]}
                </button>
              );
            }
            return (
              <button
                key={code}
                className={"flowbtn" + (code === c.flowCode ? " on" : "")}
                onClick={() => c.selectFlow(code)}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="rail-sec">
        <div className="rail-h">诉讼视角 Role</div>
        <div className="role-tog">
          <button
            className={c.role === "plaintiff" ? "on" : ""}
            onClick={() => c.setRole("plaintiff")}
          >
            原告 / 申索方
          </button>
          <button
            className={c.role === "defendant" ? "on" : ""}
            onClick={() => c.setRole("defendant")}
          >
            被告 / 应诉方
          </button>
        </div>
      </div>

      <div className="rail-sec">
        <div className="rail-h">关键日期 Key Dates</div>
        <div className="daterow">
          <div className="datefield">
            <label>立案日 Filing date</label>
            <input
              type="date"
              value={c.filing ?? ""}
              onChange={(e) => c.setFiling(e.target.value || null)}
            />
          </div>
          <div className="datefield">
            <label>送达日 Service date</label>
            <input
              type="date"
              value={c.service ?? ""}
              onChange={(e) => c.setService(e.target.value || null)}
            />
          </div>
          <div className="date-hint">
            输入日期后，各节点自动推算到期日（按 {current?.reckoning?.ruleLabel ?? "当地规则"}{" "}
            算期：起算日不计、末日逢周末/假日顺延）。命令日类期限因人而异，仅作标注。
          </div>
        </div>
      </div>
    </nav>
  );
}
