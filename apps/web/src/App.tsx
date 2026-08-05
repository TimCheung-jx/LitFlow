import { ConsoleProvider, useConsole } from "./ConsoleContext";
import { getJurisdiction, getFlow } from "./dataSource";
import { Rail } from "./components/Rail";
import { FlowCanvas } from "./components/FlowCanvas";
import { NodeInspector } from "./components/NodeInspector";
import type { Anchors } from "./lib/deadline";

function Workbench() {
  const c = useConsole();
  const j = getJurisdiction(c.jurCode);
  const flow = j ? getFlow(j, c.flowCode) : undefined;
  const anchors: Anchors = { filing: c.filing, service: c.service };

  return (
    <>
      <header>
        <div className="logo">
          <b>Lit</b>Flow
          <small>跨国诉讼程序核查工作台</small>
        </div>
        {j && (
          <div className="top-meta">
            <b>{j.court}</b>
            <br />
            {j.system} · {j.reliability === "full" ? "已核查" : "须当地律师核实"}
          </div>
        )}
      </header>
      <div className="shell">
        <Rail />
        {j && flow ? (
          <>
            <FlowCanvas jurisdiction={j} flow={flow} anchors={anchors} />
            <NodeInspector
              jurisdiction={j}
              flow={flow}
              selectedNodeKey={c.selectedNodeKey}
              role={c.role}
              anchors={anchors}
            />
          </>
        ) : (
          <main className="canvas" />
        )}
      </div>
    </>
  );
}

export function App() {
  return (
    <ConsoleProvider>
      <Workbench />
    </ConsoleProvider>
  );
}
