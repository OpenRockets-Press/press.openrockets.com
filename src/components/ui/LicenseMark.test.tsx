import {describe,it,expect} from 'vitest';
import {render,screen,cleanup} from '@testing-library/react';
import {afterEach} from 'vitest';
import {LicenseMark} from './LicenseMark';
import {licenseBrand} from '@/lib/licenseBrand';
afterEach(cleanup);
describe('Retro bitmap license marks',()=>{
 it('uses the real license and renders an image, not duplicate text',()=>{
   render(<LicenseMark license="ORP_EAGLE"/>);
   const image=screen.getByRole('img',{name:'OpenRockets Hummingbird License'});
   expect(image.getAttribute('src')).toContain('/brand/licences/retro/hummingbird-label.png');
   expect(screen.getByRole('link')).toHaveAttribute('href','https://press.openrockets.com/licenses/hummingbird');
   expect(screen.queryByText('OpenRockets Hummingbird License')).toBeNull();
 });
 it('uses consistent badge, label and icon assets for all four marks',()=>{
   for(const [value,key] of [['ORP_BEAVER','beaver'],['ORP_KANGAROO','kangaroo'],['ORP_EAGLE','hummingbird'],['MAPLE','maple']]){
     for(const variant of ['badge','label','icon'] as const)expect(licenseBrand(value,variant)?.src).toContain(key+'-'+variant+'.png');
   }
   expect(licenseBrand('MAPLE')?.name).toBe('OpenRockets MAPLE');
   expect(licenseBrand('MAPLE')?.href).toBe('https://opensource.openrockets.com/');
   expect(licenseBrand('unknown')).toBeUndefined();
 });
 it('retains the proper existing Creative Commons destination',()=>{
   expect(licenseBrand('CC_BY_NC_ND')?.href).toBe('https://creativecommons.org/licenses/by-nc-nd/4.0/');
 });
});
