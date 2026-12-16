import {describe,it,expect,afterEach} from 'vitest';
import {render,screen,cleanup} from '@testing-library/react';
import {Spinner} from '@/components/ui/Spinner';
import {BannerLoading} from './BannerLoading';
import {RichHomeShelf} from './RichHomeShelf';
import {vi} from 'vitest';
vi.mock('@tanstack/react-router',()=>({Link:({children}:any)=><a>{children}</a>,useNavigate:()=>vi.fn()}));
vi.mock('@/components/home/RichArticleCard',()=>({RichArticleCard:()=>null}));
vi.mock('@/components/home/OpenRocketsPromo',()=>({OpenRocketsPromo:()=>null}));
afterEach(cleanup);
describe('Slideshow-only GIF',()=>{
 it('keeps the shared SVG spinner intact',()=>{
   const {container}=render(<Spinner />);
   expect(container.querySelector('svg.google-spinner')).not.toBeNull();
   expect(container.querySelector('img')).toBeNull();
 });
 it('uses the custom GIF only in the slideshow loader',()=>{
   const {container}=render(<BannerLoading />);
   expect(screen.getByRole('status',{name:'Loading slideshow'})).toBeInTheDocument();
   expect(container.querySelector('img')?.getAttribute('src')).toContain('/brand/press-loading.gif');
 });
 it('restores the five original shelf loading cards',()=>{
   const {container}=render(<RichHomeShelf testId="shelf" title="Articles" items={[]} loading/>);
   expect(container.querySelectorAll('.rich-article-card')).toHaveLength(5);
   expect(container.querySelector('img')).toBeNull();
 });
});
