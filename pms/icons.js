const paths={
 share:'M12 15V2m-5 5 5-5 5 5M6 10H4v11h16V10h-2',
 map:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',
 search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
 route:'M12 2 22 12 12 22 2 12zM9 15v-4h7m-3-3 3 3-3 3',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
 cloud:'M7 19a5 5 0 1 1 .1-10 6.5 6.5 0 0 1 12.3 2A4.1 4.1 0 0 1 18 19z',
 rain:'M6 15A4.5 4.5 0 1 1 7 6.5a6.5 6.5 0 0 1 12 1A4 4 0 1 1 18 15M10 13l-1.5 4m6-4L13 18m-2 2-1 2',
 moon:'M20.7 14A9 9 0 0 1 10 3.3 9 9 0 1 0 20.7 14Z',
 locate:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM12 1v4m0 14v4M1 12h4m14 0h4M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
 home:'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5M8 12h8m-4-4v8',
 plus:'M5 12h14M12 5v14', minus:'M5 12h14', close:'M6 6l12 12M18 6 6 18', next:'m9 5 7 7-7 7',prev:'m15 5-7 7 7 7',down:'m6 9 6 6 6-6',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 11v6m0-10v.4',
 heart:'M20 5c-3-3-6-2-8 1-2-3-5-4-8-1C-2 11 7 17 12 21c5-4 14-10 8-16Z',
 link:'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2',
 swap:'M7 20V4l-4 4m4-4 4 4m6-4v16l-4-4m4 4 4-4',
 globe:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM2 12h20M12 2a15 15 0 0 1 4 10 15 15 0 0 1-4 10 15 15 0 0 1-4-10A15 15 0 0 1 12 2Z',
 clock:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM12 6v6l4 2',
 academic:'M2 9l10-5 10 5-10 5zM6 11v5q6 5 12 0v-5m3-1v6',
 library:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 food:'M4 3v6q3 4 6 0V3M7 3v18m12 0V3q-5 3-4 11h4',
 sports:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM5.6 5.6l12.8 12.8M5.6 18.4 18.4 5.6M3 10q9 1 11 11M10 3q1 9 11 11',
 lake:'M2 7q2.5 3 5 0t5 0 5 0 5 0M2 12q2.5 3 5 0t5 0 5 0 5 0M2 17q2.5 3 5 0t5 0 5 0 5 0',
 hostel:'M3 5v15m18 0v-8q0-3-3-3h-6v6M3 15h18M9 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
 admin:'M2 9 12 3l10 6zm2 11h16M6 12v5m6-5v5m6-5v5',
 mosque:'M3 21h18M5 21V11h14v10M12 3c-1 3-8 4-6 8m6-8c1 3 8 4 6 8M9 21v-4l3-3 3 3v4',
 coopmall:'M5 8h14l2 13H3zM9 10V6a3 3 0 0 1 6 0v4',
 pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
 camera:'M3 7h5l2-3h4l2 3h5v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
 play:'M6 4 20 12 6 20Z',pause:'M8 4v16m8-16v16',layers:'M2 8 12 3l10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',
 walk:'M14.5 4.5a1.8 1.8 0 1 1-3.6 0 1.8 1.8 0 0 1 3.6 0ZM9 21l2.2-6.5L14 16.5V21M7.5 13.5l2.5-4 4.2 1.2 2.8 2.8M11.8 9.8l-.8 4.7'
};
export const icon=(id,size=20)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.9" fill="none" aria-hidden="true"><path d="${paths[id]||paths.pin}"/></svg>`;
export const badge=(id,kind)=>`<span class="badge ${kind}">${icon(id==='library'?id:kind,15)}</span>`;

// QR Model 2, byte mode. Version 6-M for ordinary links and 9-M for
// longer links with intermediate stops. All encoding stays on device.
export function campusQR(url) {
  const bytes=new TextEncoder().encode(url);
  if(bytes.length>180)return null;
  const long=bytes.length>106;
  const capacity=long?182:108, ecc=long?22:16;
  const data=[0x40 | bytes.length>>4];
  let nibble=bytes.length&15;
  for(const b of bytes){data.push(nibble<<4 | b>>4);nibble=b&15}
  data.push(nibble<<4);
  for(let pad=0;data.length<capacity;pad++)data.push(pad%2?17:236);

  function mul(x,y) {
    let z=0;
    for(;y;y>>=1){if(y&1)z^=x;x=(x<<1)^((x&128)?0x11d:0)}
    return z;
  }
  let poly=[1],power=1;
  for(let i=0;i<ecc;i++){
    const next=[...poly,0];
    poly.forEach((c,j)=>next[j+1]^=mul(c,power));
    poly=next;power=mul(power,2);
  }
  const blocks=[];
  let offset=0;
  for(const size of long?[36,36,36,37,37]:[27,27,27,27]){
    const part=data.slice(offset,offset+size),check=Array(ecc).fill(0);
    offset+=size;
    for(const b of part) {
      const f=check.shift()^b;check.push(0);
      for(let j=0;j<ecc;j++)check[j]^=mul(f,poly[j+1]);
    }
    blocks.push({part,check});
  }
  const words=[];
  for(const field of ['part','check'])for(let j=0;j<blocks.at(-1)[field].length;j++){
    for(const block of blocks)if(j<block[field].length)words.push(block[field][j]);
  }
  const n=long?53:41,base=Array.from({length:n},()=>Array(n).fill(null));
  for(let j=0;j<n;j++)base[6][j]=base[j][6]=!(j%2);
  const alignmentCenters=long?[[6,26],[26,6],[26,26],[26,46],[46,26],[46,46]]:[[34,34]];
  for(const [cx,cy] of [[3,3],[n-4,3],[3,n-4],...alignmentCenters]){
    const alignment=cx!==3&&cy!==3,r=alignment?2:4;
    for(let y=cy-r;y<=cy+r;y++) for(let x=cx-r;x<=cx+r;x++){
      if(x<0||x>=n||y<0||y>=n)continue;
      const d=Math.max(Math.abs(y-cy),Math.abs(x-cx));
      base[y][x]=alignment?d!==1:d!==2&&d!==4;
    }
  }
  if(long){
    // Two mirrored copies of the version 9 BCH word.
    for(let bit=0;bit<18;bit++){
      const x=n-11+bit%3,y=Math.floor(bit/3);
      base[y][x]=base[x][y]=!!(0x09a99>>bit&1);
    }
  }
  base[n-8][8]=true;
  function fill(mask){
    const grid=base.map(r=>r.slice());
    let rem=mask<<10;
    for(let i=14;i>=10;i--) if(rem>>i&1)rem^=0x537<<(i-10);
    const fmt=((mask<<10)|rem)^0x5412;
    for(let i=0;i<15;i++){
      const dark=!!(fmt>>i&1);
      grid[i<6?i:i<8?i+1:n-15+i][8]=dark;
      grid[8][i<8?n-1-i:i===8?7:14-i]=dark;
    }
    let bit=0,up=true;
    for(let right=n-1;right>0;right-=2){
      if(right===6)right--;
      for(let i=0;i<n;i++)for(const x of [right,right-1]){
        const y=up?n-1-i:i;
        if(grid[y][x]!==null)continue;
        const a=x*y;
        const flip=[(y+x)%2,y%2,x%3,(y+x)%3,(Math.floor(y/2)+Math.floor(x/3))%2,
          a%2+a%3,(a%2+a%3)%2,((y+x)%2+a%3)%2][mask]===0;
        const dark=!!(words[bit>>3]>>(7-bit%8)&1);
        grid[y][x]=dark!==flip;bit++;
      }
      up=!up;
    }
    return grid;
  }
  function score(grid){
    let points=0,dark=0;
    for(let i=0;i<n;i++){
      const row=grid[i];
      for(let j=0;j<n;j++){
        if(row[j]) dark++;
        if(i&&j&&row[j]===row[j-1]&&row[j]===grid[i-1][j]&&row[j]===grid[i-1][j-1])points+=3;
      }
      for(const line of [row,grid.map(r=>r[i])]){
        const bits=line.map(Number).join('');
        for(const m of bits.matchAll(/0{5,}|1{5,}/g))points+=m[0].length-2;
        points+=40*(bits.match(/(?=00001011101|10111010000)/g)||[]).length;
      }
    }
    return points+10*Math.floor(Math.abs(dark*20/(n*n)-10));
  }
  let best=null,penalty=Infinity;
  for(let i=0;i<8;i++){
    const grid=fill(i),s=score(grid);
    if(s<penalty){penalty=s;best=grid}
  }
  return best;
}
