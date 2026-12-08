const RECORD_KEY = 'deda_game_record_v1';
const HISTORY_KEYS = ['deda_progress_v2','deda_progress_v1','deda_progress'];
type RecordStorage = Pick<Storage,'getItem'|'setItem'>;
const scoreValue = (value: unknown): number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : 0;
function storedMax(raw: string | null): number {
  try {
    const value = JSON.parse(raw ?? 'null');
    if(Array.isArray(value)) return Math.max(0,...value.map(row => scoreValue(row?.best)));
    if(value && typeof value==='object') return 'best' in value ? scoreValue(value.best) : Math.max(0,...Object.entries(value).filter(([key])=>/^ep\d+$/.test(key)||key==='all'||key==='favorites').map(([,score])=>scoreValue(score)));
    return scoreValue(value);
  } catch { return 0; }
}
function browserStorage():RecordStorage | null {try {return typeof window==='undefined'?null:window.localStorage;}catch{return null;}}
export function readGameRecord(storage:RecordStorage | null = browserStorage()):number {
  if(!storage) return 0;
  return Math.max(...[RECORD_KEY,...HISTORY_KEYS].map(key=>{try{return storedMax(storage.getItem(key));}catch{return 0;}}));
}
export function saveGameRecord(score:number,storage:RecordStorage | null = browserStorage()):number {
  const best=Math.max(readGameRecord(storage),scoreValue(score));
  try {storage?.setItem(RECORD_KEY,JSON.stringify({version:1,best}));}catch{/* The current record still works when browser storage is unavailable. */}
  return best;
}
