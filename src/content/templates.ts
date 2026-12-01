// The format reference files, for the /study/template preview. They are small, so they are bundled
// with that page. No React here.

import frqText from './frq/_template.json?raw';
import { parseFrqText } from './frq';
import { parseQuestionText, parseUnit } from './parse';
import questionText from './questions/_template.json?raw';
import unitText from './units/_template.md?raw';

export const TEMPLATE_UNIT = parseUnit(unitText).value;
export const TEMPLATE_QUESTIONS = parseQuestionText(questionText).value?.questions ?? null;
export const TEMPLATE_FRQS = parseFrqText(frqText).value?.frqs ?? null;
