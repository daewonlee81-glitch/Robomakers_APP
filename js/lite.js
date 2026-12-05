// lite.js — 저사양 기기(태블릿 · 오래된 PC) 알아보기
//   메모리 4GB 이하 · CPU 코어 2개 이하 · 데이터 절약 모드 → 가벼운 모드
//   주소에 ?lite=1 (켜기) · ?lite=0 (끄기) 를 붙이면 그 값으로 정하고 기억합니다.
const KEY = 'rm.lite';
function decide() {
  try {
    const q = new URLSearchParams(location.search).get('lite');
    if (q === '1' || q === '0') {
      localStorage.setItem(KEY, q);
      return q === '1';
    }
    const saved = localStorage.getItem(KEY);
    if (saved === '1' || saved === '0') return saved === '1';
  } catch (e) {
    /* 저장 공간 없음 */
  }
  const mem = navigator.deviceMemory || 8;
  const cpu = navigator.hardwareConcurrency || 8;
  return mem <= 4 || cpu <= 2 || !!navigator.connection?.saveData;
}
export const LITE = decide();
if (LITE) document.documentElement.classList.add('lite');
