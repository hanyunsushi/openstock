import {describe,expect,it} from 'vitest';
import {loadingCenter} from '@/lib/loading-region';

describe('route loader viewport positioning',()=>{
    const viewport={left:0,top:0,right:1167,bottom:816};
    const workspace={left:264,top:64,right:1167,bottom:816};
    it('keeps the center fixed while a short loading placeholder grows into a tall page',()=>{
        const placeholder={left:296,top:92,right:1120,bottom:500};
        const resolved={...placeholder,bottom:2400};
        expect(loadingCenter(workspace,viewport,placeholder)).toEqual({x:708,y:440});
        expect(loadingCenter(workspace,viewport,resolved)).toEqual({x:708,y:440});
    });
    it('intersects a clipped Console scrollport with the visual viewport',()=>{
        expect(loadingCenter({left:280,top:64,right:1300,bottom:1200},
            {left:0,top:100,right:900,bottom:700},{left:312,right:1268})).toEqual({x:606,y:400});
    });
    it('does not place the loader in an invisible loading region',()=>{
        expect(loadingCenter({left:1200,top:64,right:1500,bottom:816},viewport,{left:1230,right:1470})).toBeNull();
        expect(loadingCenter({left:0,top:900,right:1100,bottom:1200},viewport,{left:0,right:1100})).toBeNull();
    });
});
