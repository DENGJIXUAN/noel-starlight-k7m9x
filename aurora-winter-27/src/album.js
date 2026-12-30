(() => {
  'use strict';

  // Only browser-local storage. If it is disabled, use temporary storage for this tab.
  const temporary = new Map();
  let tempMusic = null;
  let opening;

  function connect() {
    if (opening) return opening;
    opening = new Promise(resolve => {
      const request = indexedDB.open('aurora-solstice-2027-album', 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        db.createObjectStore('photos', { keyPath: 'id' });
        db.createObjectStore('audio');
      };
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => db.close();
        resolve(db);
      };
      request.onerror = () => resolve(null);
      request.onblocked = () => {
        request.onsuccess = () => request.result.close();
        resolve(null);
      };
    }).catch(() => null);
    return opening;
  }

  // Wait for the transaction itself, since quota errors may occur after a request succeeds.
  async function store(name, mode, work, inMemory) {
    const db = await connect();
    if (!db) return inMemory();
    return new Promise((resolve, reject) => {
      let tx;
      const fail = () => reject(new Error(tx?.error?.name === 'QuotaExceededError'
        ? '浏览器空间不足，请清理一些空间后重试。'
        : '无法读写本地相册，请检查浏览器的存储设置。'));
      try {
        tx = db.transaction(name, mode);
        tx.onabort = fail;
        const result = work(tx.objectStore(name));
        tx.oncomplete = () => resolve(result?.result);
      } catch {
        fail();
      }
    });
  }

  const lines = {
    night: [
      '今夜多留一盏小灯，照亮你回家的路。',
      '把这颗星送给你，陪你走过长长的冬夜。',
      '今晚做个好梦吧，明早醒来有惊喜。',
      '夜再深，也有人惦记着你。圣诞快乐！'
    ],
    snow: [
      '下次落雪，约好一起去踩第一串脚印。',
      '愿新的一年像初雪，落满小小的惊喜。',
      '想把第一场雪，和第一声圣诞快乐都送给你。',
      '给冬天留一页空白，等我们一起写满。'
    ],
    warm: [
      '愿你推开家门，有暖灯，有热汤，有笑声。',
      '把这一刻的暖意，偷偷缝进你的冬衣。',
      '今夜的灯火，替我给你一个大大的拥抱。',
      '冬夜漫长，愿你常有热茶，常有人说说话。'
    ],
    rose: [
      '给平凡的一天系上蝴蝶结，当作礼物送给你。',
      '愿你的每个小心愿，都有人悄悄记得。',
      '见不到面的日子里，也常有好消息捎给你。',
      '愿你拆开礼物时，笑得像个孩子。'
    ],
    blue: [
      '把这一抹蓝寄给你，愿你常有看天的闲心。',
      '送你一片晴空，装下明年想去的远方。',
      '愿你心里有一片安静的湖，装得下满天星光。',
      '明年也一起去吹风，去看更远的天。'
    ],
    green: [
      '愿今天悄悄许下的愿，开春就发芽。',
      '圣诞树上最亮的那一枝，留给你的心愿。',
      '等冬天过去，一起去看春天的第一片新绿。',
      '愿你喜欢的事，在新的一年里慢慢开花。'
    ],
    soft: [
      '希望明年翻开相册，又多了好多一起的日子。',
      '风吹过这一页，捎去一句圣诞快乐。',
      '平常的日子里，也总有值得按下快门的瞬间。',
      '愿你喜欢的人和事，明年也都在身边。'
    ]
  };
  const next = {};

  // Choose a short greeting from the visible palette. No filenames, uploads or recognition.
  function greeting(image) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 24;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0, 24, 24);
    const pixels = ctx.getImageData(0, 0, 24, 24).data;
    canvas.width = canvas.height = 1;
    const votes = { warm: 0, rose: 0, green: 0, blue: 0 };
    let light = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
      light += .21 * r + .72 * g + .07 * b;
      const diff = Math.max(r, g, b) - Math.min(r, g, b);
      if (diff < 18) continue;
      const hue = r >= g && r >= b ? (g > b + 6 ? 'warm' : 'rose')
        : g > b + 8 ? 'green' : 'blue';
      votes[hue] += diff;
    }
    const n = pixels.length / 4;
    const tone = Object.keys(votes).sort((a, b) => votes[b] - votes[a])[0];
    const key = light / n < 53 ? 'night'
      : light / n > 198 && votes[tone] / n < 28 ? 'snow'
      : votes[tone] / n < 10 ? 'soft' : tone;
    next[key] ??= Math.floor(Math.random() * lines[key].length);
    return 'Aurora，'+lines[key][next[key]++ % lines[key].length];
  }

  function fit(source, max) {
    const w = source.naturalWidth || source.width;
    const h = source.naturalHeight || source.height;
    if (!w || !h || !Number.isFinite(w + h)) throw new Error('照片尺寸无效');
    const scale = Math.min(1, max / Math.max(w, h));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const ctx = canvas.getContext('2d', { alpha: false });
    ctx.fillStyle = '#fffaf1';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    return canvas;
  }

  async function decodePhoto(file) {
    const url = URL.createObjectURL(file);
    const img = new Image();
    let bitmap;
    try {
      try {
        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = reject;
          img.src = url;
        });
      } catch (err) {
        const brand = String.fromCharCode(...new Uint8Array(await file.slice(4, 12).arrayBuffer()));
        if (!/^ftyp(heic|heix|hevc|hevx|mif1|msf1)$/.test(brand)) throw err;
        // heic-to 1.6.7 (LGPL-3.0+, assets/heic-to-LICENSE.txt). The CSP
        // build and its bundled decoder run locally, only as a fallback.
        const { heicTo } = await import('../assets/heic-to.js');
        bitmap = await heicTo({ blob: file, type: 'bitmap' });
      }
      // Let the browser downsample large camera photos before the canvas copy.
      // Native dimensions include EXIF orientation, including rotated portraits.
      const w = img.naturalWidth, h = img.naturalHeight;
      if (!bitmap && (!w || !h)) throw new Error('照片尺寸无效');
      if (!bitmap && window.createImageBitmap && Math.max(w, h) > 1600) {
        const options = w >= h ? {resizeWidth:1600} : {resizeHeight:1600};
        try {
          bitmap = await createImageBitmap(file, { ...options, imageOrientation:'from-image', resizeQuality:'high' });
          if (!bitmap.width || !bitmap.height || (w > h) !== (bitmap.width > bitmap.height)) {
            bitmap.close();
            bitmap = null;
          }
        } catch { /* Older browsers can still draw the loaded image. */ }
      }
      return fit(bitmap || img, 1600);
    } finally {
      bitmap?.close();
      img.onload = img.onerror = null;
      img.removeAttribute('src');
      URL.revokeObjectURL(url);
    }
  }

  // The receiver accepts JPEGs up to 4,100,000 bytes. Measure the encoded
  // bytes (not the source photo) and lower quality only if necessary.
  function jpeg(canvas, quality) {
    const prefix = 'data:image/jpeg;base64,';
    for (const level of [quality, .76, .6]) {
      const src = canvas.toDataURL('image/jpeg', level);
      if (!src.startsWith(prefix) || src.length === prefix.length) break;
      const padding = src.endsWith('==') ? 2 : src.endsWith('=') ? 1 : 0;
      if ((src.length - prefix.length) * .75 - padding <= 4100000) return src;
    }
    throw new Error('无法生成适合上传的照片。');
  }

  async function prepare(file) {
    if (!file?.size || file.type === 'image/svg+xml') {
      throw new Error('请选择 JPG、PNG、HEIC 或 WebP 等照片。');
    }
    let card, small;
    try {
      card = await decodePhoto(file);
      small = fit(card, 256);
      const src = jpeg(card, .89);
      const thumb = jpeg(small, .83);
      return {
        id: Date.now().toString(36) + '-' + Math.random().toString(36).slice(2),
        width: card.width, height: card.height, src, thumb, wish: greeting(small)
      };
    } catch {
      throw new Error('这张照片打不开，请换一张或转成 JPG 后再试。');
    } finally {
      // Reclaim backing stores between files even when mobile GC is delayed.
      if (card) card.width = card.height = 1;
      if (small) small.width = small.height = 1;
    }
  }

  async function keep(photo) {
    await store('photos', 'readwrite', s => s.add(photo), () => temporary.set(photo.id, { ...photo }));
    return photo;
  }

  window.NoelAlbum = {
    prepare, keep,
    async forgetReceipt(id) {
      await store('photos','readwrite',s=>{
        const req=s.get(id);
        req.onsuccess=()=>{ if(req.result){const p=req.result;delete p.receipt;s.put(p)} };
        return req;
      },()=>{ const p=temporary.get(id);if(p)delete p.receipt });
    },
    async load() {
      const persistent = !!(await connect());
      const [photos, music] = await Promise.all([
        store('photos', 'readonly', s => s.getAll(), () => Array.from(temporary.values(), p => ({ ...p }))),
        store('audio', 'readonly', s => s.get('music'), () => tempMusic)
      ]);
      return { photos, music: music || null, persistent };
    },
    async add(file) {
      return keep(await prepare(file));
    },
    async remove(id) {
      await store('photos', 'readwrite', s => s.delete(id), () => temporary.delete(id));
    },
    async clear() {
      await store('photos', 'readwrite', s => s.clear(), () => temporary.clear());
    },
    // Capture only the records actually removed by this transaction. The
    // caller holds them briefly in memory for undo, never in a second store.
    async clearForUndo() {
      return store('photos','readwrite',s=>{
        const removed=s.getAll();
        s.clear();
        return removed;
      },()=>{
        const removed=Array.from(temporary.values());
        temporary.clear();
        return removed;
      });
    },
    async restore(records) {
      await store('photos','readwrite',s=>{
        for(const record of records)s.add(record);
      },()=>{
        for(const record of records)if(!temporary.has(record.id))temporary.set(record.id,record);
      });
    },
    async saveMusic(file) {
      await store('audio', 'readwrite', s => file ? s.put(file, 'music') : s.delete('music'),
        () => { tempMusic = file || null; });
    },
    async saveWish(id, wish) {
      const photo = await store('photos', 'readwrite', s => {
        const get = s.get(id);
        get.onsuccess = () => {
          if (get.result) s.put({ ...get.result, wish });
        };
        return get;
      }, () => {
        const record = temporary.get(id);
        if (record) record.wish = wish;
        return record;
      });
      if (!photo) throw new Error('找不到这张照片，请重新打开相册。');
    }
  };
})();
