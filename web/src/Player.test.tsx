// @vitest-environment jsdom
import {expect,it} from 'vitest'
import {render} from '@testing-library/react'
import {Track,rankSeal} from './Player'
import {draft,enrich} from './model'
it('caps goal bar',()=>{expect(render(<Track value={10} max={5}/>).container.querySelector('i')?.style.width).toBe('100%')})
it('preserves edits when enriching',()=>{
 const j=draft('https://example.com/jobs/345')
 j.title='Designer'
 expect(enrich(j,{title:'Other',company:'Demo',message:''}).title).toBe('Designer')
 expect(()=>draft('javascript:alert(1)')).toThrow()
})

it.each([
  ['Warrior III', 'Warrior'],
  ['Elite II', 'Elite'],
  ['Master IV', 'Master'],
  ['Grandmaster V', 'Grandmaster'],
  ['Epic I', 'Epic'],
  ['Legend III', 'Legend'],
  ['Mythic 0 ★', 'Mythic'],
  ['Mythical Honor 25 ★', 'Mythical_Honor'],
  ['Mythical Glory 50 ★', 'Mythical_Glory'],
  ['Mythical Immortal 100 ★', 'Mythical_Immortal'],
])('selects the correct seal for %s', (rank, file) => {
  expect(rankSeal(rank)).toBe('/Ranks/' + file + '.png')
})
