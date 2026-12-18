import {describe,it,expect,afterEach} from 'vitest';
import {render,screen,cleanup,act,fireEvent} from '@testing-library/react';
import {Spinner} from '@/components/ui/Spinner';
import {BannerLoading} from './BannerLoading';
import {HomeBanner} from './HomeBanner';
import {RichHomeShelf} from './RichHomeShelf';
import {vi} from 'vitest';
vi.mock('@/lib/api',()=>({getApiBaseUrl:()=>''}));
vi.mock('@tanstack/react-router',()=>({Link:({children}:any)=><a>{children}</a>,useNavigate:()=>vi.fn()}));
vi.mock('@/components/home/RichArticleCard',()=>({RichArticleCard:()=>null}));
vi.mock('@/components/home/OpenRocketsPromo',()=>({OpenRocketsPromo:()=>null}));
afterEach(()=>{cleanup();vi.useRealTimers();vi.unstubAllGlobals()});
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

const archivePhoto=(pubId:string,viewCount:number)=>({pubId,title:'Photo '+pubId,imageKey:'uploads/a/'+pubId+'.jpg',status:'published',viewCount});
const mockFeed=(data:unknown[])=>vi.stubGlobal('fetch',vi.fn().mockResolvedValue({ok:true,json:async()=>({data})}));
describe('Archive-only home slideshow',()=>{
 it('waits for the published feed instead of flashing a house banner',async()=>{
   let finish!:(value:unknown)=>void;
   const pending=new Promise(resolve=>{finish=resolve});
   vi.stubGlobal('fetch',vi.fn().mockReturnValue(pending));
   const {container}=render(<HomeBanner/>);
   expect(screen.getByRole('status',{name:'Loading slideshow'})).toBeInTheDocument();
   expect(container.querySelector('.home-banner-image')).toBeNull();
   await act(async()=>{finish({ok:true,json:async()=>({data:[archivePhoto('low',1),archivePhoto('top',100)]})});});
   const first=screen.getByAltText('Photo top');
   fireEvent.load(first);
   expect(screen.getByRole('link',{name:'Open artifact: Photo top'})).toBeInTheDocument();
   expect(container.querySelector('img[src*="wp-content"]')).toBeNull();
 });
 it('advances four seconds after an archive photograph loads',async()=>{
   vi.useFakeTimers();
   mockFeed([archivePhoto('low',1),archivePhoto('top',100)]);
   await act(async()=>{render(<HomeBanner/>)});
   fireEvent.load(screen.getByAltText('Photo top'));
   act(()=>vi.advanceTimersByTime(3999));
   expect(screen.getByAltText('Photo top')).toBeInTheDocument();
   act(()=>vi.advanceTimersByTime(1));
   expect(screen.getByAltText('Photo low')).toBeInTheDocument();
   fireEvent.load(screen.getByAltText('Photo low'));
   act(()=>vi.advanceTimersByTime(4000));
   expect(screen.getByAltText('Photo top')).toBeInTheDocument();
 });
 it('skips unreadable photos and hides the carousel when none are available',async()=>{
   mockFeed([archivePhoto('low',1),archivePhoto('top',100)]);
   await act(async()=>{render(<HomeBanner/>)});
   fireEvent.error(screen.getByAltText('Photo top'));
   expect(screen.getByAltText('Photo low')).toBeInTheDocument();
   fireEvent.error(screen.getByAltText('Photo low'));
   expect(screen.queryByTestId('home-banner')).toBeNull();
 });
 it('does not display house banners if the featured feed is empty',async()=>{
   mockFeed([]);
   await act(async()=>{render(<HomeBanner/>)});
   expect(screen.queryByTestId('home-banner')).toBeNull();
 });
});
