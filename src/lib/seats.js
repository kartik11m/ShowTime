export const seats = Array.from({length:90}, (_,i) => {
  const row = Math.floor(i/9)
  const col = i % 9
  return {
    id:String.fromCharCode(65+row) + (col+1),
    x:col-4 + Math.floor(col/3)-1,
    y:row*.24,
    z:-2+row*1.36
  }
})
