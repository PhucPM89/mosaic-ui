import type { ReactNode } from 'react';

export type ComponentGroup = 'Actions' | 'Inputs' | 'Overlays' | 'Feedback' | 'Data';

export type Verdict = 'pending' | 'approved' | 'changes';

export interface PropDoc {
  prop: string;
  type: string;
  defaultVal: string;
  description: string;
}

export interface ComponentGuideContent {
  summary: string;
  whenToUse: string;
  whenNotToUse: string;
  a11y: string;
}

export interface ComponentGuideEntry {
  sourcePath: string;
  en: ComponentGuideContent;
  vi: ComponentGuideContent;
}

export interface ComponentSpec {
  id: string;
  name: string;
  group: ComponentGroup;
  summary: string;
  criteria: readonly string[];
  propsDoc: readonly PropDoc[];
  renderPlayground: () => {
    stage: ReactNode;
    controls: ReactNode;
    code: string;
  };
}

export interface ComponentEvaluation {
  verdict: Verdict;
  checkedCriteria: string[];
  notes: string;
}

export type EvaluationStore = Record<string, ComponentEvaluation>;
