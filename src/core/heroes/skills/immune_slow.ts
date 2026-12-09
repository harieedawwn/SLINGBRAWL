import type { SkillEffect } from '../registry';
import { num } from '../types';

/** Passive (launch slot): no slowing from mud or goo floor zones. Registered by the Skills constructor; nothing to do per shot. */
export const immuneSlow: SkillEffect = () => undefined;
