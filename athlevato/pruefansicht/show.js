const links=[...document.querySelectorAll('nav a')];
function display(key){
 const target=links.find(a=>a.dataset.step===key)||links[0];
 for(const link of links){
   document.getElementById(link.dataset.step).hidden=link!==target;
   if(link===target)link.setAttribute('aria-current','step');else link.removeAttribute('aria-current');
 }
}
for(const link of links)link.addEventListener('click',e=>{
 e.preventDefault();history.replaceState(null,'',link.hash);display(link.dataset.step);
});
display(location.hash.slice(1));