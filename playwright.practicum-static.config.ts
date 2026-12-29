import {defineConfig} from '@playwright/test';
import base from './playwright.private.config';
export default defineConfig({...base,testMatch:['**/final-practicum-mobile.spec.ts','**/review-lab.spec.ts','**/practicum-verifier.spec.ts','**/review-bank.spec.ts'],timeout:90000});
