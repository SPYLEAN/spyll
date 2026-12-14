export const REVIEW_KEY='spyll.studentReview.v1';
export const REVIEW_AFTER_MS=600000;
export const REVIEW_PREFIX='SPYLL student rating: ';
export function reviewMessage(stars:number,comment:string){return REVIEW_PREFIX+stars+'/5'+(comment.trim()?'\n'+comment.trim().slice(0,1500):'\nNo written comment.');}
export function parseReview(message:string){const m=message.match(/^SPYLL student rating: ([1-5])\/5(?:\n|$)/);return m?{stars:Number(m[1]),comment:message.slice(m[0].length).trim()}:null;}
export function readReviewState(){try{const v=JSON.parse(localStorage.getItem(REVIEW_KEY)||'{}');return {activeMs:Math.min(REVIEW_AFTER_MS,Math.max(0,Number(v.activeMs)||0)),dismissedUntil:Number(v.dismissedUntil)||0,submitted:Boolean(v.submitted)}}catch{return {activeMs:0,dismissedUntil:0,submitted:false}}}
export function saveReviewState(value:ReturnType<typeof readReviewState>){try{localStorage.setItem(REVIEW_KEY,JSON.stringify(value));return true}catch{return false}}
