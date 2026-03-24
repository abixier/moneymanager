function triggerCamera(){
  // Check if camera is disabled in settings
  if(db.settings.cameraEnabled===false){
    showToast('📷 Camera is disabled. Enable it in Settings → Camera.','warn');
    return;
  }
  // First time: show permission modal
  if(!db.settings.cameraPermGranted){
    _cameraPendingCapture=true;
    openModal('modal-camera-permission');
    return;
  }
  _doTriggerCamera();
}
let _cameraPendingCapture=false;
function _doTriggerCamera(){
  const inp=document.getElementById('camera-input');
  if(!inp)return;
  // Update capture constraint with preferred device if set
  if(db.settings.cameraDeviceId){
    inp.setAttribute('data-device',db.settings.cameraDeviceId);
  }
  inp.click();
}
function _onCameraAllow(){
  db.settings.cameraPermGranted=true;
  db.settings.cameraEnabled=true;
  saveDB();
  updateCameraToggleUI();
  closeModal('modal-camera-permission');
  if(_cameraPendingCapture){_cameraPendingCapture=false;_doTriggerCamera();}
}
function _onCameraDeny(){
  _cameraPendingCapture=false;
  closeModal('modal-camera-permission');
}
function setCameraEnabled(enabled){
  db.settings.cameraEnabled=enabled;
  if(!enabled) db.settings.cameraPermGranted=false;
  saveDB();
  updateCameraToggleUI();
  showCameraDeviceRow();
  if(enabled&&!db.settings.cameraPermGranted){
    // prompt permission on enable
    openModal('modal-camera-permission');
  }
}
function updateCameraToggleUI(){
  const tog=document.getElementById('camera-enabled-toggle');
  const sub=document.getElementById('camera-toggle-sub');
  const enabled=db.settings.cameraEnabled!==false;
  if(tog)tog.checked=enabled;
  if(sub)sub.textContent=enabled?'Camera access is enabled':'Camera access is disabled';
}
function showCameraDeviceRow(){
  const row=document.getElementById('camera-device-row');
  if(!row)return;
  const enabled=db.settings.cameraEnabled!==false;
  if(enabled){row.style.display='';refreshCameraDevices();}
  else row.style.display='none';
}
async function refreshCameraDevices(){
  const sel=document.getElementById('camera-device-select');
  const compat=document.getElementById('camera-device-compat');
  if(!sel)return;
  if(!navigator.mediaDevices||!navigator.mediaDevices.enumerateDevices){
    if(compat)compat.textContent='⚠️ Device selection not supported in this browser.';
    return;
  }
  try{
    // Request camera permission to get labels
    const stream=await navigator.mediaDevices.getUserMedia({video:true});
    stream.getTracks().forEach(t=>t.stop());
    const devices=await navigator.mediaDevices.enumerateDevices();
    const cams=devices.filter(d=>d.kind==='videoinput');
    sel.innerHTML='<option value="">Default / Auto (Back camera)</option>';
    cams.forEach((d,i)=>{
      const opt=document.createElement('option');
      opt.value=d.deviceId;
      opt.textContent=d.label||('Camera '+(i+1));
      sel.appendChild(opt);
    });
    const saved=db.settings.cameraDeviceId||'';
    if(saved&&sel.querySelector(`option[value="${saved}"]`))sel.value=saved;
    if(compat)compat.textContent=cams.length>0?`${cams.length} camera(s) found`:'No cameras detected';
  }catch(e){
    if(compat)compat.textContent='⚠️ Could not enumerate cameras: '+e.message;
  }
}
function saveCameraDevice(deviceId){
  db.settings.cameraDeviceId=deviceId;
  saveDB();
  showToast(deviceId?'📷 Camera device saved':'📷 Using default camera','info');
}
async function compressImage(dataUrl,maxBytes,quality=0.85){
  return new Promise(resolve=>{
    const img=new Image();
    img.onload=()=>{
      const canvas=document.createElement('canvas');
      let {width,height}=img;
      // Scale down if needed
      const maxDim=1800;
      if(width>maxDim||height>maxDim){
        if(width>height){height=Math.round(height*maxDim/width);width=maxDim;}
        else{width=Math.round(width*maxDim/height);height=maxDim;}
      }
      canvas.width=width;canvas.height=height;
      canvas.getContext('2d').drawImage(img,0,0,width,height);
      let q=quality;
      const tryCompress=()=>{
        const out=canvas.toDataURL('image/jpeg',q);
        const bytes=(out.length-22)*3/4;
        if(bytes<=maxBytes||q<=0.3){resolve(out);}
        else{q-=0.1;tryCompress();}
      };
      tryCompress();
    };
    img.src=dataUrl;
  });
}
function handleReceipt(e){
  const file=e.target.files[0];
  if(!file)return;
  e.target.value=''; // reset so same file can be re-selected
  const MAX=2*1024*1024;
  const reader=new FileReader();
  reader.onload=async ev=>{
    let dataUrl=ev.target.result;
    if(file.type.startsWith('image/')&&file.size>MAX){
      dataUrl=await compressImage(dataUrl,MAX);
    } else if(!file.type.startsWith('image/')&&file.size>MAX){
      showToast('❌ File too large! Max 2MB for non-images.','error');return;
    }
    receiptData=dataUrl;
    document.getElementById('receipt-zone')?.style && (document.getElementById('receipt-zone').style.display='');
    document.getElementById('receipt-zone')?.classList.add('has-file');
    const img=document.getElementById('rz-preview');
    if(img){ if(file.type.startsWith('image/')){img.src=receiptData;img.style.display='block';} else img.style.display='none'; }
    const _rfn=document.getElementById('rz-fname'); if(_rfn) _rfn.textContent='📄 '+file.name;
    const _rrb=document.getElementById('rz-remove-btn'); if(_rrb) _rrb.style.display='block';
  };
  reader.readAsDataURL(file);
}
async function handleReceiptWithOCR(e){
  const file=e.target.files[0];
  if(!file)return;
  e.target.value=''; // reset input so camera can be triggered again
  const MAX=2*1024*1024;
  const reader=new FileReader();
  reader.onload=async ev=>{
    let receiptRaw=ev.target.result;
    if(file.size>MAX){
      receiptRaw=await compressImage(receiptRaw,MAX);
      showToast('📷 Image compressed to fit 2MB limit','info');
    }
    receiptData=receiptRaw;
    document.getElementById('receipt-zone')?.style && (document.getElementById('receipt-zone').style.display='');
    document.getElementById('receipt-zone')?.classList.add('has-file');
    const img=document.getElementById('rz-preview');
    if(img){img.src=receiptData;img.style.display='block';}
    const rzfname=document.getElementById('rz-fname'); if(rzfname) rzfname.textContent='📷 Photo captured';
    const rzrmbtn=document.getElementById('rz-remove-btn'); if(rzrmbtn) rzrmbtn.style.display='block';
    // OCR via Anthropic API
    const oclEl=document.getElementById('ocr-loading'); if(oclEl) oclEl.style.display='block';
    const obrEl=document.getElementById('ocr-result-banner'); if(obrEl) obrEl.style.display='none';
    try{
      const base64=receiptData.split(',')[1];
      const mediaType=file.type||'image/jpeg';
      const resp=await fetch('https://api.anthropic.com/v1/messages',{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({
          model:'claude-sonnet-4-20250514',
          max_tokens:300,
          messages:[{role:'user',content:[
            {type:'image',source:{type:'base64',media_type:mediaType,data:base64}},
            {type:'text',text:'Extract from this receipt: total amount (number only), date (YYYY-MM-DD), store/vendor name, and best expense category from this list: Food, Transport, Shopping, Health, Entertainment, Education, Bills, Personal Care, Others. Respond ONLY with JSON: {"amount":0,"date":"","store":"","category":""}'}
          ]}]
        })
      });
      const _ol1=document.getElementById('ocr-loading'); if(_ol1) _ol1.style.display='none';
      if(resp.ok){
        const data=await resp.json();
        const text=data.content.map(i=>i.text||'').join('');
        const clean=text.replace(/```json|```/g,'').trim();
        const parsed=JSON.parse(clean);
        let filled=[];
        if(parsed.amount>0){document.getElementById('tx-amount').value=parsed.amount;filled.push('Amount: '+fmt(parsed.amount));}
        if(parsed.date&&parsed.date.match(/^\d{4}-\d{2}-\d{2}$/)){document.getElementById('tx-date').value=parsed.date;filled.push('Date: '+fmtDate(parsed.date));}
        if(parsed.store){document.getElementById('tx-desc').value=parsed.store;filled.push('Store: '+parsed.store);}
        if(parsed.category){
          const cats=document.getElementById('tx-category');
          for(let opt of cats.options){if(opt.value.toLowerCase().includes(parsed.category.toLowerCase())){cats.value=opt.value;selectCategory(opt.value,null);filled.push('Category: '+opt.value);break;}}
        }
        if(filled.length){
          const _obr1=document.getElementById('ocr-result-banner'); if(_obr1){_obr1.style.display='block';_obr1.textContent='✅ Auto-filled: '+filled.join(' • ');}
          checkBalanceWarning();
        }else{const _obr2=document.getElementById('ocr-result-banner'); if(_obr2){_obr2.style.display='block';_obr2.textContent='📷 Receipt captured! Please fill in the details manually.';} }
      }else{const _ol2=document.getElementById('ocr-loading'); if(_ol2) _ol2.style.display='none'; showToast('Could not read receipt. Please fill manually.','warn');}
    }catch(err){const _ol3=document.getElementById('ocr-loading'); if(_ol3) _ol3.style.display='none'; console.error('OCR error:',err);showToast('Receipt captured! Fill details manually.','warn');}
  };
  reader.readAsDataURL(file);
}
function removeReceipt(){
  receiptData=null;
  document.getElementById('receipt-input').value='';
  const ci=document.getElementById('camera-input');if(ci)ci.value='';
  const zone=document.getElementById('receipt-zone');
  if(zone){zone.style.display='none';zone.classList.remove('has-file');}
  const _rzp=document.getElementById('rz-preview'); if(_rzp){_rzp.style.display='none';_rzp.src='';}
  const _rzf=document.getElementById('rz-fname'); if(_rzf) _rzf.textContent='';
  const _rzr=document.getElementById('rz-remove-btn'); if(_rzr) _rzr.style.display='none';
  const _ocb=document.getElementById('ocr-result-banner'); if(_ocb) _ocb.style.display='none';
  const _ocl=document.getElementById('ocr-loading'); if(_ocl) _ocl.style.display='none';
}
function resetReceipt(){
  receiptData=null;
  const inp=document.getElementById('receipt-input');if(inp)inp.value='';
  const ci=document.getElementById('camera-input');if(ci)ci.value='';
  const zone=document.getElementById('receipt-zone');if(zone){zone.style.display='none';zone.classList.remove('has-file');}
  const img=document.getElementById('rz-preview');if(img){img.style.display='none';img.src='';}
  const fname=document.getElementById('rz-fname');if(fname)fname.textContent='';
  const rb=document.getElementById('rz-remove-btn');if(rb)rb.style.display='none';
  const ob=document.getElementById('ocr-result-banner');if(ob)ob.style.display='none';
  const ol=document.getElementById('ocr-loading');if(ol)ol.style.display='none';
}
function formatFileSize(b){if(b<1024)return b+'B';if(b<1048576)return(b/1024).toFixed(1)+'KB';return(b/1048576).toFixed(1)+'MB';}

// ===== BALANCE WARNING =====
function checkBalanceWarning(){
  const w=document.getElementById('balance-warning'),wa=document.getElementById('warning-available');
  if(currentTxType!=='expense'&&currentTxType!=='transfer'){w.style.display='none';return;}
  const amt=parseFloat(document.getElementById('tx-amount').value)||0;
  if(!amt){w.style.display='none';return;}
  const accId=currentTxType==='transfer'?document.getElementById('tx-from-account').value:document.getElementById('tx-account').value;
  if(!accId){w.style.display='none';return;}
  const acc=db.accounts.find(a=>a.id===accId);if(!acc){w.style.display='none';return;}
  let avail=acc.balance;
  if(editingTxId){const old=db.transactions.find(t=>t.id===editingTxId);if(old&&(old.type==='expense'||(old.type==='transfer'&&old.accountId===accId)))avail+=old.amount;}
  const goalProtected=getGoalProtectedAmount(accId);
  const spendable=avail-goalProtected;
  if(amt>avail){
    w.style.display='block';wa.textContent=fmt(avail);
    _shakeEl(w);_shakeEl(document.getElementById('tx-amount-hero'));
  } else if(goalProtected>0&&amt>spendable&&!editingTxId){
    w.style.display='block';
    wa.textContent=`${fmt(spendable)} (${fmt(goalProtected)} protected for goals)`;
    _shakeEl(w);
  } else {w.style.display='none';}
}

function _shakeEl(el){
  if(!el)return;
  el.classList.remove('shake-error');
  void el.offsetWidth;
  el.classList.add('shake-error');
  el.addEventListener('animationend',()=>el.classList.remove('shake-error'),{once:true});
}