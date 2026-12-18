import {describe,it,expect} from 'vitest';
import {pressArtifactRedirect,scienteenArtifactUrl,publicationIdFromSlug} from './publicationCanonical';
const scienteen={publisherId:'scienteen',shortId:'aBc1234',status:'published'};
describe('Scienteen canonical artifact links',()=>{
 it('redirects only published Scienteen publications on Press',()=>{
   expect(pressArtifactRedirect('press.openrockets.com',scienteen)).toBe('https://scienteen.com/aBc1234');
   expect(pressArtifactRedirect('scienteen.com',scienteen)).toBeUndefined();
   expect(pressArtifactRedirect('press.openrockets.com.evil.example',scienteen)).toBeUndefined();
   expect(pressArtifactRedirect('press.openrockets.com',{...scienteen,publisherId:'nyrj'})).toBeUndefined();
   expect(pressArtifactRedirect('press.openrockets.com',{...scienteen,status:'pending_review'})).toBeUndefined();
 });
 it('rejects malformed IDs and preserves native Press links',()=>{
   for(const shortId of ['','abc123','abc12345','//evil','a/b/c/d','%2fabc1'])expect(scienteenArtifactUrl({...scienteen,shortId})).toBeUndefined();
   expect(scienteenArtifactUrl({...scienteen,publisherId:null})).toBeUndefined();
   expect(publicationIdFromSlug('article-title-012abc345def6789')).toBe('012abc345def6789');
   expect(publicationIdFromSlug('article-title-../../bad')).toBeUndefined();
 });
});
