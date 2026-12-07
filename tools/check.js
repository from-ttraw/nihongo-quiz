// 주관식 채점 검사: node tools/check.js  (실패가 있으면 종료 코드 1)
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'..');
const src=fs.readFileSync(path.join(R,'index.html'),'utf8').split('<script>')[1].split('</script>')[0];
const g=re=>{const m=src.match(re);if(!m)throw new Error('index.html에서 찾지 못함: '+re);return m[0]};
const code=g(/const RE=[^;]*;/)+g(/const norm=[^\n]*/)+';const toHira='+g(/toHira=s=>[^;]*;/).slice(7)+g(/function accepted[^\n]*/)+'\n'+src.slice(src.indexOf('function units'),src.indexOf('function assignTypes'))+';return [isRight,RE]';
const [isRight,RE]=new Function(code)();
const kj=s=>s.replace(RE,'$1'),kn=s=>s.replace(RE,'$2');
// 첫 번째 {漢字|よみ}만 한자로, 나머지는 히라가나로 (섞어 쓰기)
const mix=s=>{let i=0;return s.replace(RE,(m,k,r)=>i++===0?k:r)};
const JP=/[぀-ヿ一-鿿]/;let n=0,bad=[];
for(const f of ['N5','N4','KAIWA']){const p=path.join(R,'data',f+'.json');if(!fs.existsSync(p))continue;
 for(const q of JSON.parse(fs.readFileSync(p,'utf8')).questions){const a=q.options[q.answer];if(!JP.test(a))continue;n++;
  const must=[kj(a),kn(a),mix(a)];if(q.full)must.push(kj(q.full),kn(q.full),mix(q.full));
  for(const v of must)if(!isRight(q,v))bad.push(f+' '+q.id+' 정답인데 오답 처리: '+v);
  if(!/（　）/.test(q.q)&&kn(q.q).replace(/[\s。、]/g,'')!==kn(a).replace(/[\s。、]/g,'')&&isRight(q,kn(q.q)))bad.push(f+' '+q.id+' 안 바꾼 문장이 정답 처리: '+kn(q.q));
 }}
// 바꾸기 문제: 앞 단어를 빼고 바뀐 부분부터 써도 정답, 어미만 쓰면 오답
{const all=[];for(const f of ['N5','N4','KAIWA']){const p=path.join(R,'data',f+'.json');if(fs.existsSync(p))all.push(...JSON.parse(fs.readFileSync(p,'utf8')).questions)}
 const q=all.find(x=>x.id==='n5-20261207-c30');
 if(q){for(const v of ['すごくねむいです','ねむいです','眠いです'])if(!isRight(q,v))bad.push(q.id+' 바뀐 부분부터 썼는데 오답 처리: '+v);
  for(const v of ['です','いです'])if(isRight(q,v))bad.push(q.id+' 어미만 썼는데 정답 처리: '+v)}}
// 오답 보기는 오답, 회화 작문(일본어로 써 보세요)은 한자·히라가나·섞어 쓰기, 끝의 よ/ね 생략, 앞의 감탄사(うん、すみません、…) 생략도 정답
{const INT=/^(うん|はい|いえいえ|えー|あ|じゃあ|すみません|よかったら|いま|こんど|これ|それ)、/;
 for(const f of ['N5','N4','KAIWA']){const p=path.join(R,'data',f+'.json');if(!fs.existsSync(p))continue;
 for(const q of JSON.parse(fs.readFileSync(p,'utf8')).questions){
  q.options.forEach((o,i)=>{if(i!==q.answer&&JP.test(o)&&isRight(q,kn(o)))bad.push(f+' '+q.id+' 오답 보기가 정답 처리: '+kn(o))});
  if(f!=='KAIWA'||!q.full||!q.ko||kj(q.full).length>18||/[：:]/.test(q.full))continue;
  const w=Object.assign({},q,{options:[q.full,'','',''],answer:0,acc:[kj(q.full),kn(q.full)].concat(q.alt||[]),wr:1});
  const F=q.full.replace(/[。！？]+$/,''),vs=[kj(q.full),kn(q.full),mix(q.full)];
  if(/(よね|よ|ね)$/.test(F))vs.push(kn(F.replace(/(よね|よ|ね)$/,'')));
  if(INT.test(kn(F)))vs.push(kn(F).replace(INT,''));
  for(const v of vs)if(!isRight(w,v))bad.push(f+' '+q.id+' 작문 정답인데 오답 처리: '+v);
  if(isRight(w,'これ'))bad.push(f+' '+q.id+' 작문에 엉뚱한 답이 정답 처리');
 }}}
// 단어 문제: 형용사·명사 뒤에 だ/です를 붙여도 정답
{const w={options:['{大変|たいへん}','x','y','z'],answer:0,acc:['大変','たいへん'],cop:['だ','です'],q:'힘듦/큰일',full:'{大変|たいへん}'};
 for(const v of ['たいへんだ','大変です','たいへん'])if(!isRight(w,v))bad.push('단어 문제 '+v+' 오답 처리');
 if(isRight(w,'だ'))bad.push('단어 문제 だ만 써도 정답 처리')}
console.log('검사한 문제',n,'실패',bad.length);bad.slice(0,30).forEach(x=>console.log(' - '+x));process.exit(bad.length?1:0);
