import { redirect } from '../_lib.js';
export const onRequestGet = () => redirect('/dashboard', { 'Set-Cookie': 'stay_sess=; HttpOnly; Path=/; Max-Age=0' });
