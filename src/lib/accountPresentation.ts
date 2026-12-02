export const accountAvatarFallback='https://openrockets.com/merch/public/images/openrockets-hackerman-skull-dark.png';
export function accountGreeting(name?:string|null){
 const first=name?.trim().split(/\s+/u)[0];
 return first ? 'Hi, '+first+'!' : 'Hi!';
}
