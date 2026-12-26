const keys=['gross','tickets','refunds','pending','net']
const usd=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'})
const display=(k,v)=>k==='tickets'?v.toLocaleString('en-US'):usd.format(v/100)
const total=(films,k)=>films.reduce((sum,f)=>sum+f[k],0)
const ink='#181928',muted='#575d72',red='#d92750',teal='#007c78'
const notes='USD · Includes bundled snacks. Net = collection − refunds − outstanding. Cancelled seats excluded.'
const heading=r=>r.comparison?'Movie comparison':'Movie collections'
const subtitle=r=>r.period+' · Booking date · '+Intl.DateTimeFormat().resolvedOptions().timeZone+
  (r.search?' · Search: '+r.search:'')
const stamp=r=>'Updated '+r.updated.toLocaleString()

function surface(width,height){
  const canvas=document.createElement('canvas')
  canvas.width=width*2
  canvas.height=height*2
  const ctx=canvas.getContext('2d')
  ctx.scale(2,2)
  ctx.textBaseline='middle'
  function box(x,y,w,h,color){
    ctx.fillStyle=color
    ctx.fillRect(x,y,w,h)
  }
  function text(value,x,y,size,color=ink,bold=false,align='left',max=1100){
    ctx.font=(bold?'bold ':'')+size+'px Arial, sans-serif'
    ctx.fillStyle=color
    ctx.textAlign=align
    ctx.fillText(String(value),x,y,max)
  }
  return {canvas,ctx,box,text}
}

// Both downloads carry the same chart snapshot. Each panel has its own scale.
function chart(r){
  const {canvas,ctx,box,text}=surface(1100,242)
  box(0,0,1100,242,ink)
  const secondary=r.metric==='tickets'?'net':'tickets'
  for(const [i,key] of [r.metric,secondary].entries()){
    const x=24+i*550
    const films=r.comparison?r.films:[...r.films].sort((a,b)=>b[key]-a[key]).slice(0,5)
    const peak=Math.max(1,...films.map(f=>f[key]))
    text(r.labels[key]+(!r.comparison && r.films.length>5?'   /   Top 5':''),x,28,19,'white',true)
    const gap=178/films.length
    films.forEach((film,j)=>{
      const y=51+gap*(j+.5)
      const alt=r.comparison?j:i
      const fill=ctx.createLinearGradient(x+194,0,x+382,0)
      fill.addColorStop(0,alt?'#29aeae':'#ef365f')
      fill.addColorStop(1,alt?'#84ede2':'#ffc482')
      text(film.title,x,y,15,'#f6f6fd',false,'left',184)
      box(x+194,y-6,188,12,'#353749')
      box(x+194,y-6,188*film[key]/peak,12,fill)
      text(display(key,film[key]),x+500,y,15,'white',true,'right',112)
    })
  }
  box(549,20,1,202,'#434458')
  return canvas
}

async function pdf(r,graph,name){
  const {jsPDF}=await import('jspdf')
  const doc=new jsPDF({orientation:'landscape',format:'a4',compress:true})
  doc.setProperties({title:heading(r)+' · '+r.period,author:'ShowTime'})
  const pages=[]
  for(let index=0;index<r.films.length;){
    const rows=r.films.slice(index,index+(index?14:8))
    pages.push(rows)
    index+=rows.length
  }
  pages.forEach((rows,page)=>{
    if(page) doc.addPage()
    const {canvas,ctx,box,text}=surface(1180,834)
    box(0,0,1180,834,'white')
    box(40,30,6,30,red)
    text('ShowTime',57,46,25,red,true)
    text(heading(r),210,46,28,ink,true)
    text(stamp(r),1140,46,15,muted,false,'right')
    text(subtitle(r),40,85,16,muted)
    if(!page) ctx.drawImage(graph,40,110,1100,242)
    let y=page?110:372
    const cols=[547,673,818,970,1126]
    box(40,y,1100,38,'#eceef5')
    text('Movie',54,y+19,15,ink,true)
    keys.forEach((k,i)=>text(r.labels[k],cols[i],y+19,15,ink,true,'right'))
    y+=38
    const last=page===pages.length-1
    for(const [idx,film] of [...rows,...(last?[null]:[])].entries()){
      if(!film || idx%2) box(40,y,1100,38,film?'#f7f8fb':'#dff6f3')
      text(film?.title || 'Total',54,y+19,16,ink,!film,'left',335)
      keys.forEach((k,i)=>text(display(k,film?film[k]:total(r.films,k)),cols[i],y+19,16,
        k==='net'?teal:ink,!film || k==='net','right',120))
      y+=38
    }
    text(notes,40,798,14,muted)
    text((page+1)+' / '+pages.length,1140,798,15,ink,true,'right')
    doc.addImage(canvas,'PNG',0,0,297,210,undefined,'FAST')
  })
  doc.save(name+'.pdf')
}

async function excel(r,graph,name){
  const {default:ExcelJS}=await import('exceljs')
  const book=new ExcelJS.Workbook()
  book.creator='ShowTime'
  const sheet=book.addWorksheet('Collections',{views:[{state:'frozen',ySplit:4,showGridLines:false}],
    pageSetup:{orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0}})
  const fill=argb=>({type:'pattern',pattern:'solid',fgColor:{argb}})
  const money='"$"#,##0.00;[Red]("$"#,##0.00);"$"0.00'
  ;[48,21,17,18,19,21].forEach((w,i)=>{sheet.getColumn(i+1).width=w})
  function banner(row,value,dark=false){
    sheet.mergeCells('A'+row+':F'+row)
    const cell=sheet.getCell('A'+row)
    cell.value=value
    cell.font={name:'Calibri',bold:dark,size:dark?16:11,color:{argb:dark?'FFFFFFFF':'FF464E64'}}
    cell.fill=fill(dark?'FF181928':'FFF2F4F9')
    cell.alignment={vertical:'middle',indent:1,wrapText:true}
    sheet.getRow(row).height=dark?34:26
  }
  banner(1,'ShowTime   /   '+heading(r),true)
  banner(2,subtitle(r))
  banner(3,stamp(r)+'   ·   '+notes)
  const headers=sheet.getRow(4)
  headers.values=['Movie',...keys.map(k=>r.labels[k])]
  headers.height=24
  headers.eachCell(cell=>{
    cell.fill=fill('FF9C1E46')
    cell.font={bold:true,color:{argb:'FFFFFFFF'}}
    cell.alignment={vertical:'middle',horizontal:'center'}
  })
  const end=r.films.length+4
  sheet.autoFilter='A4:F'+end
  for(let n=5;n<=end+1;n++){
    const film=r.films[n-5]
    const row=sheet.getRow(n)
    row.height=film?30:27
    row.getCell(1).value=film?.title || 'Total'
    keys.forEach((k,i)=>{
      const col=String.fromCharCode(66+i)
      const cell=row.getCell(i+2)
      const result=(film?film[k]:total(r.films,k))/(k==='tickets'?1:100)
      if(!film) cell.value={formula:'SUBTOTAL(109,'+col+'5:'+col+end+')',result}
      else if(k==='net') cell.value={formula:'ROUND(B'+n+'-D'+n+'-E'+n+',2)',result}
      else cell.value=result
      cell.numFmt=k==='tickets'?'#,##0':money
    })
    row.eachCell((cell,i)=>{
      cell.fill=fill(!film?'FFDFF6F3':n%2?'FFFFFFFF':'FFF4F5F9')
      cell.font={bold:!film || i===6,color:{argb:i===6?'FF007C78':'FF181928'}}
      cell.alignment={vertical:'middle',horizontal:i===1?'left':'right',wrapText:i===1,indent:1}
    })
  }
  sheet.addConditionalFormatting({ref:'F5:F'+end,rules:[{type:'dataBar',priority:1,
    cfvo:[{type:'num',value:0},{type:'max'}],color:{argb:'FF9FE4DD'}}]})
  banner(end+3,'Chart snapshot   /   '+r.period,true)
  const image=book.addImage({base64:graph.toDataURL('image/png'),extension:'png'})
  sheet.addImage(image,{tl:{col:0,row:end+3},ext:{width:960,height:211}})
  const blob=new Blob([await book.xlsx.writeBuffer()],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
  const link=document.createElement('a')
  link.href=URL.createObjectURL(blob)
  link.download=name+'.xlsx'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}

export async function exportReport(type,r){
  const name='ShowTime-'+heading(r).replace(' ','-')+'-'+r.period.replace(/[^a-z0-9-]+/gi,'-')
  return (type==='PDF'?pdf:excel)(r,chart(r),name)
}
