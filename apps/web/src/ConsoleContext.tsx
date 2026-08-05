// 核查界面会话状态：法域 / 流程 / 视角 / 关键日期 / 选中节点 / 子流程下钻栈
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { Role } from "./types";
import { getJurisdictions, getJurisdiction, firstFlowCode } from "./dataSource";

interface ConsoleState {
  jurCode: string;
  flowCode: string;
  role: Role;
  selectedNodeKey: string | null;
  subStack: string[]; // 下钻前的 flowCode 栈
  filing: string | null;
  service: string | null;
}

interface ConsoleContextValue extends ConsoleState {
  selectJurisdiction: (code: string) => void;
  selectFlow: (code: string) => void;
  setRole: (role: Role) => void;
  selectNode: (key: string | null) => void;
  drillInto: (subFlow: string) => void;
  drillBack: () => void;
  setFiling: (d: string | null) => void;
  setService: (d: string | null) => void;
}

const Ctx = createContext<ConsoleContextValue | null>(null);

function initialFlow(code: string): string {
  const j = getJurisdiction(code);
  return j ? firstFlowCode(j) ?? "litigation" : "litigation";
}

export function ConsoleProvider({ children }: { children: ReactNode }) {
  const firstJur = getJurisdictions()[0]?.code ?? "nsw";
  const [state, setState] = useState<ConsoleState>({
    jurCode: firstJur,
    flowCode: initialFlow(firstJur),
    role: "plaintiff",
    selectedNodeKey: null,
    subStack: [],
    filing: null,
    service: null,
  });

  const value = useMemo<ConsoleContextValue>(
    () => ({
      ...state,
      selectJurisdiction: (code) =>
        setState((s) => ({
          ...s,
          jurCode: code,
          flowCode: initialFlow(code),
          subStack: [],
          selectedNodeKey: null,
        })),
      selectFlow: (code) =>
        setState((s) => ({ ...s, flowCode: code, subStack: [], selectedNodeKey: null })),
      setRole: (role) => setState((s) => ({ ...s, role })),
      selectNode: (key) => setState((s) => ({ ...s, selectedNodeKey: key })),
      drillInto: (subFlow) =>
        setState((s) => ({
          ...s,
          subStack: [...s.subStack, s.flowCode],
          flowCode: subFlow,
          selectedNodeKey: null,
        })),
      drillBack: () =>
        setState((s) => {
          if (s.subStack.length === 0) return s;
          const prev = s.subStack[s.subStack.length - 1];
          return {
            ...s,
            flowCode: prev,
            subStack: s.subStack.slice(0, -1),
            selectedNodeKey: null,
          };
        }),
      setFiling: (d) => setState((s) => ({ ...s, filing: d })),
      setService: (d) => setState((s) => ({ ...s, service: d })),
    }),
    [state],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useConsole(): ConsoleContextValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useConsole must be used within ConsoleProvider");
  return v;
}
