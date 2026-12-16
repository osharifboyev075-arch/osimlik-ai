const photoInput=document.getElementById('photoInput');
const preview=document.getElementById('preview');
const identifyBtn=document.getElementById('identifyBtn');
const statusEl=document.getElementById('status');
const result=document.getElementById('result');
const apiKeyInput=document.getElementById('apiKey');
let selectedFile=null;
apiKeyInput.value=localStorage.getItem('plantnet_api_key')||'';
document.getElementById('saveKey').addEventListener('click',()=>{
  const key=apiKeyInput.value.trim();
  if(!key){localStorage.removeItem('plantnet_api_key');setStatus('Saqlangan API kaliti o‘chirildi.','');return;}
  localStorage.setItem('plantnet_api_key',key);
  setStatus('API kaliti ushbu brauzerda saqlandi.','');
});
function setStatus(message,type=''){statusEl.textContent=message;statusEl.className='status '+type;}
function chooseFile(file){
  if(!file)return;
  if(!file.type.startsWith('image/')){setStatus('Iltimos, rasm faylini tanlang.','error');return;}
  if(file.size>10*1024*1024){setStatus('Rasm hajmi 10 MB dan kichik bo‘lishi kerak.','error');return;}
  selectedFile=file;
  preview.src=URL.createObjectURL(file);preview.hidden=false;
  document.getElementById('uploadIcon').hidden=true;
  document.getElementById('uploadTitle').textContent=file.name;
  document.getElementById('uploadHint').textContent='Boshqa rasm tanlash uchun bosing';
  identifyBtn.disabled=false;result.hidden=true;setStatus('Rasm tayyor. Aniqlash tugmasini bosing.');
}
photoInput.addEventListener('change',e=>chooseFile(e.target.files[0]));
const dropArea=document.getElementById('dropArea');
dropArea.addEventListener('dragover',e=>{e.preventDefault();});
dropArea.addEventListener('drop',e=>{e.preventDefault();chooseFile(e.dataTransfer.files[0]);});
identifyBtn.addEventListener('click',identifyPlant);
async function identifyPlant(){
  const key=apiKeyInput.value.trim()||localStorage.getItem('plantnet_api_key');
  if(!key){document.querySelector('.settings').open=true;setStatus('Avval PlantNet API kalitini kiriting va saqlang.','error');return;}
  if(!selectedFile)return;
  identifyBtn.disabled=true;identifyBtn.textContent='⏳ Aniqlanmoqda...';setStatus('AI rasmni tahlil qilmoqda. Biroz kuting...','busy');result.hidden=true;
  try{
    const form=new FormData();form.append('images',selectedFile);
    const organ=document.getElementById('organ').value;
    if(organ!=='auto')form.append('organs',organ);
    const url='https://my-api.plantnet.org/v2/identify/all?api-key='+encodeURIComponent(key)+'&lang=en&include-related-images=false';
    const response=await fetch(url,{method:'POST',body:form});
    const data=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(data.message||data.error||'API so‘rovi bajarilmadi ('+response.status+'). Kalitni tekshiring.');
    if(!data.results||!data.results.length)throw new Error('Bu rasmda o‘simlik aniqlanmadi. Boshqa, tiniqroq rasmni sinab ko‘ring.');
    showResult(data.results[0]);setStatus('Aniqlash yakunlandi.','');
  }catch(err){setStatus(err.message||'Xatolik yuz berdi. Internet va API kalitini tekshiring.','error');}
  finally{identifyBtn.disabled=!selectedFile;identifyBtn.textContent='🌱 O‘simlikni aniqlash';}
}
function showResult(item){
  const species=item.species||{};
  const names=species.commonNames||[];
  const score=Math.round((item.score||0)*100);
  document.getElementById('plantName').textContent=names[0]||species.scientificNameWithoutAuthor||'Noma’lum o‘simlik';
  document.getElementById('latinName').textContent=species.scientificNameWithoutAuthor||'Ilmiy nom topilmadi';
  document.getElementById('score').textContent=score+'%';
  document.getElementById('meterFill').style.width=score+'%';
  document.getElementById('family').textContent=species.family?.scientificName||'Ma’lumot yo‘q';
  document.getElementById('otherNames').textContent=names.slice(1,4).join(', ')||'Ma’lumot yo‘q';
  result.hidden=false;result.scrollIntoView({behavior:'smooth',block:'nearest'});
}