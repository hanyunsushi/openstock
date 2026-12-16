import { describe, expect, it } from 'vitest';
import { placeFloatingPanel } from '../components/ui/floating-placement';

const viewport = { left: 10, top: 20, right: 370, bottom: 600 };
const anchor = { left: 160, right: 220, top: 50, bottom: 82 };

describe('shared action and selection panels', () => {
    it('centers below the actual button with an eight pixel bridge', () => {
        expect(placeFloatingPanel(anchor, viewport, 180, 110)).toMatchObject({
            side: 'bottom', align: 'center', top: 90, left: 100,
        });
    });
    it('flips above and aligns to the trailing edge', () => {
        const corner = { left: 310, right: 354, top: 540, bottom: 584 };
        expect(placeFloatingPanel(corner, viewport, 180, 110)).toMatchObject({
            side: 'top', align: 'end', top: 422, left: 174,
        });
    });
    it('constrains long lists and honors the visual viewport offset', () => {
        const edge = { left: 11, right: 55, top: 270, bottom: 302 };
        expect(placeFloatingPanel(edge, viewport, 340, 900)).toMatchObject({
            side: 'bottom', align: 'start', maxHeight: 282, left: 18,
        });
    });
});
