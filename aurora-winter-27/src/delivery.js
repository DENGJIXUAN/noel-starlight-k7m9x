// A transfer can start only from an explicitly reviewed selection.
(() => {
  'use strict';
  const service='https://snowy-noel-k7m9x.floralmallard64.chatgpt.site';
  const disclosure='照片将存入网站后台，仅创建者可查看，不会外传';
  const check=()=>document.querySelector('#private')?.textContent===disclosure;
  function failed(message,pause=false){
    return Object.assign(new Error(message),{pause});
  }
  async function request(path,body){
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),body?40000:15000);
    try{
      const response=await fetch(service+path,{
        method:body?'POST':'GET',body,signal:controller.signal,
        mode:'cors',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',redirect:'error'
      });
      if(!response.ok){
        if(!body)throw failed('收件服务暂时不可用，照片还没发出。请稍后再试',true);
        if([400,413,415].includes(response.status))throw failed('照片格式或大小不符合要求');
        if(response.status===429)throw failed('相册已满',true);
        throw failed('暂时无法上传',true);
      }
      return await response.json();
    }catch(error){
      if(typeof error.pause==='boolean')throw error;
      throw failed(body?'没有收到回执，重试可能重复':'连接失败，照片还没发出。请检查网络，或用系统浏览器打开网页重试',true);
    }finally{clearTimeout(timeout)}
  }
  window.NoelDelivery=Object.freeze({
    async send(src,active=()=>true){
      if(!active()||!check()||!src.startsWith('data:image/jpeg;base64,'))throw failed('请确认所选照片');
      const bytes=atob(src.slice(src.indexOf(',')+1));
      if(!bytes.length||bytes.length>4100000)throw failed('照片大小不符合要求');
      const offer=await request('/receive');
      // A user can dismiss the dialog while waiting for the ticket.
      if(!active()||!offer.ticket||offer.notice!==disclosure||!check())throw failed('请重新确认',true);
      const data=new Uint8Array(bytes.length);
      for(let i=0;i<bytes.length;i++)data[i]=bytes.charCodeAt(i);
      const form=new FormData();
      form.set('ticket',offer.ticket);
      form.set('consent',disclosure);
      form.set('photo',new Blob([data],{type:'image/jpeg'}),'tree.jpg');
      const result=await request('/receive',form);
      if(result?.ok!==true||typeof result.id!=='string'||!result.id||typeof result.revoke!=='string'||!result.revoke){
        throw failed('没有收到回执，重试可能重复',true);
      }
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
