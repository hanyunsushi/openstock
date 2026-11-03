import {afterEach,describe,expect,it,vi} from 'vitest';
import {fitCardBalance} from '@/lib/fit-card-balance';

afterEach(()=>vi.unstubAllGlobals());

function fixture() {
    const listeners: (()=>void)[]=[];
    const disconnected=vi.fn();
    class Observer {
        constructor(callback:()=>void){listeners.push(callback);}
        observe=vi.fn();
        disconnect=disconnected;
    }
    vi.stubGlobal('ResizeObserver',Observer);
    vi.stubGlobal('MutationObserver',Observer);
    const addEventListener=vi.fn(),removeEventListener=vi.fn();
    vi.stubGlobal('document',{fonts:{addEventListener,removeEventListener,ready:new Promise(()=>{})}});
    const setProperty=vi.fn();
    const box={clientWidth:86} as HTMLElement;
    const amount={scrollWidth:60,style:{setProperty}} as unknown as HTMLElement;
    const stop=fitCardBalance(box,amount);
    return {box,amount,setProperty,listeners,disconnected,addEventListener,removeEventListener,stop};
}

describe('card balance fitting',()=>{
    it('fits the displayed old digits while a new short target animates, then restores full size',()=>{
        const f=fixture();
        Object.defineProperty(f.amount,'scrollWidth',{value:200,configurable:true});
        f.listeners[1]();
        expect(Number(f.setProperty.mock.lastCall?.[1])).toBeCloseTo(85/200);
        Object.defineProperty(f.amount,'scrollWidth',{value:40});
        f.listeners[1]();
        expect(f.setProperty.mock.lastCall?.[1]).toBe('1');
    });
    it('rechecks actual widths when a narrow card or fallback font changes',()=>{
        const f=fixture();
        Object.defineProperty(f.box,'clientWidth',{value:50});
        f.listeners[0]();
        expect(Number(f.setProperty.mock.lastCall?.[1])).toBeCloseTo(49/60);
        Object.defineProperty(f.amount,'scrollWidth',{value:140});
        f.addEventListener.mock.calls[0][1]();
        expect(Number(f.setProperty.mock.lastCall?.[1])).toBeCloseTo(49/140);
    });
    it('disconnects both observers and font events and ignores callbacks after unmount',()=>{
        const f=fixture();
        f.stop();
        expect(f.disconnected).toHaveBeenCalledTimes(2);
        expect(f.removeEventListener).toHaveBeenCalledWith('loadingdone',f.addEventListener.mock.calls[0][1]);
        f.setProperty.mockClear();
        f.listeners.forEach(callback=>callback());
        expect(f.setProperty).not.toHaveBeenCalled();
    });
});
