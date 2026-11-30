import { redirect } from './_lib.js';
export const onRequestGet = ({ env }) => redirect(env.SUPPORT_URL || '/invite');
