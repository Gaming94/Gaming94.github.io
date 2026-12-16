// Loaded only when the user starts AI background removal.
// Image blobs stay in this browser; the engine and model are fetched externally.
const engineUrl = 'https://esm.sh/@imgly/background-removal@1.5.5';
let enginePromise;
let report = () => {};
const config = {
  output: { format: 'image/png', quality: 1 },
  progress: (key, current, total) => {
    if (key.startsWith('fetch:')) {
      const percent = total > 0 ? Math.min(100, Math.round(current / total * 100)) : null;
      report('AI 리소스 다운로드 중' + (percent === null ? '…' : ' (개별 리소스 ' + percent + '%)'));
    } else {
      report('AI 배경 분석 중…');
    }
  }
};
async function loadEngine() {
  if (!enginePromise) {
    enginePromise = import(engineUrl).then(module => {
      if (typeof module.removeBackground !== 'function') throw new Error('AI 엔진을 사용할 수 없습니다.');
      return module.removeBackground;
    }).catch(error => { enginePromise = null; throw error; });
  }
  return enginePromise;
}
export async function removeLocalBackground(file, onProgress) {
  report = onProgress;
  try {
    report('AI 엔진 준비 중…');
    const removeBackground = await loadEngine();
    report('AI 배경 분석 중…');
    const result = await removeBackground(file, config);
    if (!(result instanceof Blob) || result.type !== 'image/png') throw new Error('AI 출력 형식 오류');
    return result;
  } catch (error) {
    console.error('Local background removal failed', error);
    throw new Error('AI 배경 제거에 실패했어요. 네트워크와 브라우저를 확인하고 다시 시도해 주세요.');
  } finally {
    report = () => {};
  }
}
