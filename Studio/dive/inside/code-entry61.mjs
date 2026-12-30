/* Local input only. Accept keyboard digit variants with an exact length check.
   No character is removed. The temporary code is never persisted or logged. */
export function readDigits(field) {
 const raw=field.value;
 if(!/^[0-9٠-٩۰-۹]{8}$/u.test(raw)){
   field.reportValidity();
   return null;
 }
 return raw.replace(/[٠-٩۰-۹]/gu,ch=>String(ch.charCodeAt(0)-(ch<'۰'?0x660:0x6f0)));
}
