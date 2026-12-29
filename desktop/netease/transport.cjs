// MIT protocol compatibility with API Enhanced 4.41.1. See LICENSE in this folder.
// Fixed destinations only. No arbitrary headers, external relays or cookie jar.
const crypto = require('node:crypto');
const https = require('node:https');
const webKey = '-----BEGIN PUBLIC KEY-----\nMIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQDgtQn2JZ34ZC28NWYpAUd98iZ37BUrX/aKzmFbt7clFSs6sXqHauqKWqdtLkF2KexO40H1YTX8z2lSgBBOAxLsvaklV8k4cBFK9snQXE9/DDaFt6Rr7iVZMldczhC0JNgTz+SHXT6CBHuX3e9SdB1Ua44oncaTWz7OBGLbCiK45wIDAQAB\n-----END PUBLIC KEY-----';
const destinations = { web:'music.163.com', pc:'interfacepc.music.163.com', log:'clientlog.music.163.com' };
const deviceId = crypto.randomUUID().replaceAll('-', '');

function encrypt(text, key, web) {
  const cipher = crypto.createCipheriv(web ? 'aes-128-cbc' : 'aes-128-ecb', key, web ? '0102030405060708' : null);
  return Buffer.concat([cipher.update(text,'utf8'),cipher.final()]).toString(web ? 'base64' : 'hex');
}
function weapi(data) {
  const secret = crypto.randomBytes(12).toString('base64');
  const block = Buffer.alloc(128);
  Buffer.from(secret).reverse().copy(block,112);
  return {
    params: encrypt(encrypt(JSON.stringify(data),'0CoJUm6Qyw8W8jud',true),secret,true),
    encSecKey: crypto.publicEncrypt({key:webKey,padding:crypto.constants.RSA_NO_PADDING},block).toString('hex')
  };
}
function eapi(uri, data) {
  const text = JSON.stringify(data);
  const digest = crypto.createHash('md5').update('nobody'+uri+'use'+text+'md5forencrypt').digest('hex');
  return {params:encrypt([uri,text,digest].join('-36cd479b6b5-'),'e82ckenh8dichen8',false).toUpperCase()};
}
function request(uri, data, cookie, mode='pc', signal) {
  if (!Object.hasOwn(destinations,mode) || !/^\/api\/[\w/]+$/.test(uri)) throw Error('Invalid route');
  const web = mode==='web', log = mode==='log' || uri==='/api/feedback/weblog';
  const header = {
    os: log ? 'osx' : 'pc', appver: log ? '3.1.10.5100' : '3.1.17.204416',
    osver:log ? '15.5' : 'Microsoft-Windows-10-Professional-build-19045-64bit',
    deviceId, channel:'netease', versioncode:'140', resolution:'1920x1080',
    buildver:String(Math.floor(Date.now()/1000)), requestId: Date.now()+'_'+crypto.randomInt(1000,10000),
    __csrf:'', ...cookie
  };
  const payload = web ? weapi({...data,e_r:false,csrf_token:header.__csrf})
    : eapi(uri,{...data,e_r:false,header:log ? JSON.stringify(header) : header});
  const body = new URLSearchParams(payload).toString();
  return new Promise((resolve,reject)=>{
    const req = https.request({
      hostname:destinations[mode], path:(web?'/weapi/':'/eapi/')+uri.slice(5), method:'POST',
      signal:signal || AbortSignal.timeout(14000),
      headers:{
        'User-Agent':log?'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/124.0.0.0 Safari/537.36':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36',
        'Referer':'https://music.163.com/', 'Content-Type':'application/x-www-form-urlencoded',
        'Content-Length':Buffer.byteLength(body), 'Accept-Encoding':'identity',
        Cookie:Object.entries(header).map(([k,v])=>k+'='+encodeURIComponent(v)).join('; ')
      }
    },res=>{
      const status=res.statusCode;
      if(status!==200){res.resume();resolve({status,body:{code:status}});return}
      let text='';
      res.setEncoding('utf8');
      res.on('error',reject);
      res.on('data',chunk=>{text+=chunk;if(text.length>24*1024*1024)res.destroy(Error('Response too large'))});
      res.on('end',()=>{
        try {
          const result=JSON.parse(text);
          resolve({status,body:result,cookies:(res.headers['set-cookie']||[]).map(x=>x.split(';')[0]).join(';')});
        } catch {reject(Error('Invalid API response'))}
      });
    });
    req.on('error',reject);
    req.end(body);
  });
}
module.exports={request};
