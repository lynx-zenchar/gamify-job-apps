// @vitest-environment jsdom
import {expect,it} from 'vitest'
import {render} from '@testing-library/react'
import {Track} from './Player'
import {draft,enrich} from './model'
it('caps goal bar',()=>{expect(render(<Track value={10} max={5}/>).container.querySelector('i')?.style.width).toBe('100%')})
it('preserves edits when enriching',()=>{
 const j=draft('https://example.com/jobs/345')
 j.title='Designer'
 expect(enrich(j,{title:'Other',company:'Demo',message:''}).title).toBe('Designer')
 expect(()=>draft('javascript:alert(1)')).toThrow()
})