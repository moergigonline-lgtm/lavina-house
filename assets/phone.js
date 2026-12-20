// Every Libyan way of writing a number becomes 2189XXXXXXXX, so the number typed at
// checkout matches the one the customer registered their card with.
export function phone(input){
 const latin=String(input??'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
 const d=latin.replace(/\D/g,'').replace(/^00/,'');
 if(/^2180?9\d{8}$/.test(d))return '218'+d.replace(/^2180?/,'');
 if(/^0?9\d{8}$/.test(d))return '218'+d.replace(/^0/,'');
 // A visitor's foreign number, only when written with its country code.
 return /^\s*(\+|00)/.test(latin)&&/^[1-9]\d{8,14}$/.test(d)&&!d.startsWith('218')?d:null;
}
