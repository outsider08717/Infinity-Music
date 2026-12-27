// 仅有真实收听记录时才加载。复用预热用的 https，不在 URL 或日志中传递登录信息。
module.exports = async function report(API_HOST, rec, raw) {
  if (typeof raw !== 'string' || !Number.isSafeInteger(rec?.id) || rec.id <= 0 || !rec.uid ||
      !Number.isSafeInteger(rec.time) || rec.time < 5) return false;
  const token = raw.match(/(?:^|;)\s*MUSIC_U=([^;]+)/);
  if (!token) return false;
  const cookie = { MUSIC_U: decodeURIComponent(token[1].trim()), uid: String(rec.uid) };
  const csrf = raw.match(/(?:^|;)\s*__csrf=([^;]+)/);
  if (csrf) cookie.__csrf = csrf[1].trim();
  const { id, sourceid, time } = rec;
  const stamp = Date.now();
  function post(v1) {
    const data = { id, sourceid, time, cookie };
    if (v1) Object.assign(data, { total: rec.total, name: rec.name, artist: rec.artist });
    const body = JSON.stringify(data);
    const url = API_HOST + (v1 ? '/scrobble/v1' : '/scrobble') + '?timestamp=' + stamp;
    return new Promise((resolve, reject) => {
      const req = require('https').request(url, {
        method: 'POST', signal: AbortSignal.timeout(20000),
        headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
      }, res => {
        let text = '';
        res.setEncoding('utf8');
        res.on('error', reject);
        res.on('data', part => {
          text += part;
          if (text.length > 65536) res.destroy(new Error('Oversized report response'));
        });
        res.on('end', () => {
          let result;
          try { result = JSON.parse(text); } catch {}
          resolve(res.statusCode === 200 && result ? result : { code: res.statusCode });
        });
      });
      req.on('error', reject);
      req.end(body);
    });
  }
  // 断线时沿用本条的请求键重试。若 play 已确认，绝不因 startplay 异常重复提交。
  let r;
  try { r = await post(false); }
  catch {
    await new Promise(resolve => setTimeout(resolve, 1200));
    r = await post(false).catch(() => ({}));
  }
  const play = r.details?.play;
  if (r.code === 200 && play?.code === 200 && play.success !== false &&
      (play.data == null || play.data === 'success' || play.data === true)) return true;
  if ([301, 401, 403, 429].includes(play?.code || r.code)) return false;
  const alt = await post(true);
  // PLV / PLD 失败的响应也可能带 code: 200。
  return !!(alt.code === 200 && alt.details?.plv?.fileName && alt.details?.pld?.fileName);
};
