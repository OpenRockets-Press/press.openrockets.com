import {describe,it,expect,vi,afterEach} from 'vitest';
import {render,screen,fireEvent,cleanup} from '@testing-library/react';
import {RichHomeShelf} from './RichHomeShelf';
import {accountGreeting,accountAvatarFallback} from '@/lib/accountPresentation';
vi.mock('@tanstack/react-router',()=>({Link:({children}:any)=><a>{children}</a>,useNavigate:()=>vi.fn()}));
vi.mock('@/components/home/RichArticleCard',()=>({RichArticleCard:({article}:any)=><article data-testid="publication-card">{article.title}</article>}));
vi.mock('@/components/home/OpenRocketsPromo',()=>({OpenRocketsPromo:()=>null}));
afterEach(cleanup);
const items=Array.from({length:15},(_,i)=>({id:i,title:'Paper '+i})) as any;
describe('Press shelves and account presentation',()=>{
 it('renders ten real articles immediately and expands the next batch synchronously',()=>{
  render(<RichHomeShelf testId="papers" title="Research" items={items}/>);
  expect(screen.getAllByTestId('publication-card')).toHaveLength(10);
  expect(screen.getByText('Paper 9')).toBeInTheDocument();
  fireEvent.click(screen.getByText('See more artifacts'));
  expect(screen.getAllByTestId('publication-card')).toHaveLength(15);
 });
 it('renders a real empty state instead of an endless shimmer',()=>{
  render(<RichHomeShelf testId="papers" title="Research" items={[]}/>);
  expect(screen.getByText('No articles found.')).toBeInTheDocument();
 });
 it('uses the same master header avatar and first name greeting',()=>{
  expect(accountGreeting('  Test Writer  ')).toBe('Hi, Test!');
  expect(accountGreeting('')).toBe('Hi!');
  expect(accountAvatarFallback).toContain('openrockets-hackerman-skull-dark.png');
 });
});
