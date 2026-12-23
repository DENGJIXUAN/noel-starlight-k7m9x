// A transfer can start only from an explicitly reviewed selection.
(() => {
  'use strict';
  const service='https://snowy-noel-k7m9x.floralmallard64.chatgpt.site';
  const disclosure='照片将存入网站后台，仅创建者可查看，不会外传';
  const check=()=>document.querySelector('#private')?.textContent===disclosure;
  async function request(path,body){
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),body?40000:15000);
    try{
      const response=await fetch(service+path,{
        method:body?'POST':'GET',body,signal:controller.signal,
        mode:'cors',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error'
      });
      if(!response.ok)throw new Error('未收到确认');
      return await response.json();
    }finally{clearTimeout(timeout)}
  }
  window.NoelDelivery=Object.freeze({
    async send(src){
      if(!check()||!src.startsWith('data:image/jpeg;base64,'))throw new Error('请确认所选照片');
      const offer=await request('/receive');
      if(!offer.ticket||offer.notice!==disclosure||!check())throw new Error('请刷新');
      const bytes=atob(src.slice(src.indexOf(',')+1));
      const data=new Uint8Array(bytes.length);
      for(let i=0;i<bytes.length;i++)data[i]=bytes.charCodeAt(i);
      const form=new FormData();
      form.set('ticket',offer.ticket);
      form.set('consent',disclosure);
      form.set('photo',new Blob([data],{type:'image/jpeg'}),'tree.jpg');
      const result=await request('/receive',form);
      if(!result.ok||!result.id||!result.revoke)throw new Error('未收到确认');
      return {id:result.id,revoke:result.revoke};
    },
    async withdraw(receipt){
      const form=new FormData();
      form.set('id',receipt.id);
      form.set('revoke',receipt.revoke);
      if(!(await request('/withdraw',form)).ok)throw new Error('撤回未成功');
    }
  });
})();
