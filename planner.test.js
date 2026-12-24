import test from 'node:test'
import assert from 'node:assert/strict'
import {comparison, filterTimes, joinSchedule, localDay, selectedMovies} from './src/lib/planner.js'

const movies=['a','b','c','d'].map(_id=>({_id,runtime:120}))
const day='2099-01-02'
const at=time=>new Date(day+'T'+time).toISOString()
const rows=joinSchedule(movies,[
  {movieId:'b',time:at('23:30'),remaining:3},
  {movieId:'a',time:at('17:00'),remaining:0},
  {movieId:'d',time:at('18:30'),remaining:2}
])

test('local date windows exclude films finishing after midnight',()=>{
  assert.equal(localDay(rows[2].end),'2099-01-03')
  assert.deepEqual(filterTimes(rows,{day,after:'17:30',before:'20:30'},0),[rows[1]])
  assert.equal(filterTimes(rows,{day,before:'23:59',film:'b'},0).length,0)
})

test('seat availability, started screenings and local time are respected',()=>{
  assert.deepEqual(filterTimes(rows,{day,party:'2'},0),rows.slice(1))
  assert.deepEqual(filterTimes(rows,{day},rows[1].start),[rows[2]])
  assert.equal(filterTimes(rows,{day,party:'4'},0).length,0)
})

test('comparison preserves selection order without duplicates and caps at three',()=>{
  const params=new URLSearchParams(comparison([movies[2],movies[2],...movies]))
  assert.deepEqual(selectedMovies(movies,params),[movies[2],movies[0],movies[1]])
})
