/* StockPilot Inventory Management - client-side demo using localStorage */
(() => {
  "use strict";
  const KEY = "stockpilot_inventory_v1";
  const $ = (id) => document.getElementById(id);
  const todayISO = () => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
  const uid = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,7)}`;
  const money = (n) => new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:2}).format(Number(n)||0);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const dateText = (s) => s ? new Date(`${s}T00:00:00`).toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"}) : "—";
  const seed = {
    categories:["Electronics","Office Supplies","Accessories","Furniture"],
    suppliers:[
      {id:"sup-1",name:"Northstar Distributors",contact:"Arun Kumar",email:"sales@northstar.example",phone:"+91 98765 43210"},
      {id:"sup-2",name:"Metro Office Mart",contact:"Priya S",email:"hello@metro.example",phone:"+91 91234 56780"}
    ],
    products:[
      {id:"p-1",name:"Wireless Mouse",sku:"ACC-001",category:"Electronics",cost:650,price:899,stock:42,reorder:10,supplier:"sup-1"},
      {id:"p-2",name:"Mechanical Keyboard",sku:"ACC-002",category:"Electronics",cost:2200,price:2999,stock:8,reorder:10,supplier:"sup-1"},
      {id:"p-3",name:"A4 Paper Ream",sku:"OFF-001",category:"Office Supplies",cost:240,price:320,stock:75,reorder:15,supplier:"sup-2"},
      {id:"p-4",name:"Desk Organiser",sku:"OFF-002",category:"Office Supplies",cost:390,price:549,stock:0,reorder:8,supplier:"sup-2"},
      {id:"p-5",name:"USB-C Hub",sku:"ACC-003",category:"Accessories",cost:1250,price:1699,stock:19,reorder:5,supplier:"sup-1"}
    ],
    transactions:[]
  };
  let state = loadState(), modalState = null, toastTimer;
  function loadState(){
    try { const raw=localStorage.getItem(KEY); if(raw){const d=JSON.parse(raw); if(d && Array.isArray(d.products)&&Array.isArray(d.categories)&&Array.isArray(d.suppliers)&&Array.isArray(d.transactions)) return d;} } catch(e){console.warn("Could not read saved inventory",e);}
    return structuredClone(seed);
  }
  function save(){ localStorage.setItem(KEY,JSON.stringify(state)); }
  function supplierName(id){return state.suppliers.find(s=>s.id===id)?.name || "—";}
  function productName(t){return state.products.find(p=>p.id===t.productId)?.name || t.productName || "Deleted product";}
  function stockStatus(p){return p.stock<=0?"out":p.stock<=p.reorder?"low":"healthy";}
  function statusHTML(p){const s=stockStatus(p);return `<span class="pill ${s}">${s==="out"?"Out of stock":s==="low"?"Low stock":"In stock"}</span>`;}
  function showToast(message){const t=$("toast");t.textContent=message;t.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("show"),2600);}
  function navigate(view){document.querySelectorAll(".page").forEach(p=>p.classList.remove("active-page"));$(view+"View").classList.add("active-page");document.querySelectorAll(".nav-link").forEach(b=>b.classList.toggle("active",b.dataset.view===view));$("pageName").textContent=view[0].toUpperCase()+view.slice(1);$("sidebar").classList.remove("open");render();}
  function renderAdmin(){const a=state.admin||{},name=a.name||"Admin User";$("adminName").textContent=name;$("adminRole").textContent=a.role||"Administrator";$("greetName").textContent=a.name||"Admin";const initials=a.name?name.split(/\s+/).slice(0,2).map(w=>w[0]).join("").toUpperCase():"AD";document.querySelectorAll(".avatar,.top-avatar").forEach(el=>el.textContent=initials);}
  function openAdmin(){const a=state.admin||{};openModal("Admin details",field("name","Name","text",a.name||"Admin User")+field("role","Role","text",a.role||"Administrator")+field("email","Email","email",a.email||"",{required:false})+field("phone","Phone","tel",a.phone||"",{required:false}),d=>{const name=d.name.trim(),role=d.role.trim();if(!name||!role)throw Error("Name and role are required.");state.admin={name,role,email:d.email.trim(),phone:d.phone.trim()};save();closeModal();render();showToast("Admin details saved");});}
  function render(){renderAdmin();renderDashboard();renderProducts();renderCategories();renderSuppliers();renderTransactions();renderReports();refreshCategoryFilter();}
  function renderDashboard(){
    const products=state.products, units=products.reduce((a,p)=>a+p.stock,0), value=products.reduce((a,p)=>a+p.stock*p.cost,0), low=products.filter(p=>stockStatus(p)!=="healthy");
    $("statProducts").textContent=products.length;$("statUnits").textContent=units.toLocaleString("en-IN");$("statValue").textContent=money(value);$("statLow").textContent=low.length;
    const chart=$("categoryChart"), groups=state.categories.map(c=>({name:c,qty:products.filter(p=>p.category===c).reduce((a,p)=>a+p.stock,0)})).filter(x=>x.qty>0);
    if(!groups.length) chart.innerHTML='<div class="empty-state">Add products to see your inventory breakdown.</div>';
    else {const max=Math.max(...groups.map(g=>g.qty),1);chart.innerHTML=groups.map(g=>`<div class="bar-group"><div class="bar-track"><div class="bar" style="height:${Math.max(5,g.qty/max*100)}%"><span class="bar-value">${g.qty}</span></div></div><div class="bar-label" title="${esc(g.name)}">${esc(g.name)}</div></div>`).join("");}
    $("lowStockList").innerHTML=low.length?low.slice(0,5).map(p=>`<div class="alert-item"><span class="alert-dot"></span><div><strong>${esc(p.name)}</strong><small>${esc(p.sku)} · Reorder level ${p.reorder}</small></div><span class="alert-qty">${p.stock} left</span></div>`).join(""):'<div class="empty-state">You’re all caught up.</div>';
    const recent=[...state.transactions].sort((a,b)=>b.date.localeCompare(a.date)||b.createdAt-a.createdAt).slice(0,5);
    $("recentTransactions").innerHTML=recent.length?recent.map(transactionRow).join(""):'<tr><td colspan="5" class="empty-row">No transactions recorded yet.</td></tr>';
  }
  function transactionRow(t){return `<tr><td><strong>${esc(productName(t))}</strong></td><td><span class="pill ${t.type}">Stock ${t.type}</span></td><td>${t.quantity}</td><td>${dateText(t.date)}</td><td>${esc(t.reference||"—")}</td></tr>`;}
  function renderProducts(){
    const q=($("productSearch")?.value||"").toLowerCase(), cat=$("categoryFilter")?.value||"", filter=$("stockFilter")?.value||"";
    const list=state.products.filter(p=>(!q||[p.name,p.sku,supplierName(p.supplier)].join(" ").toLowerCase().includes(q))&&(!cat||p.category===cat)&&(!filter||(filter==="low"?stockStatus(p)==="low":filter==="out"?stockStatus(p)==="out":stockStatus(p)==="healthy")));
    $("productsTable").innerHTML=list.length?list.map(p=>`<tr><td><div class="product-cell"><div class="product-thumb">▤</div><div><strong>${esc(p.name)}</strong><small>${esc(supplierName(p.supplier))}</small></div></div></td><td>${esc(p.sku)}</td><td>${esc(p.category)}</td><td>${money(p.cost)}</td><td><strong>${p.stock}</strong> <span style="color:#71839d">units</span></td><td>${statusHTML(p)}</td><td><div class="row-actions"><button class="small-btn" data-edit-product="${p.id}">Edit</button><button class="small-btn danger" data-delete-product="${p.id}">Delete</button></div></td></tr>`).join(""):'<tr><td colspan="7" class="empty-row">No products match your search.</td></tr>';
    $("productCount").textContent=`Showing ${list.length} of ${state.products.length} products`;
  }
  function renderCategories(){
    $("categoriesGrid").innerHTML=state.categories.length?state.categories.map(c=>{const ps=state.products.filter(p=>p.category===c);return `<article class="entity-card"><div class="product-thumb" style="margin-bottom:13px">▧</div><h3>${esc(c)}</h3><p>${ps.length} product${ps.length===1?"":"s"} · ${ps.reduce((a,p)=>a+p.stock,0)} units</p><div class="entity-meta"><span>${money(ps.reduce((a,p)=>a+p.stock*p.cost,0))}</span><button data-delete-category="${esc(c)}">Remove</button></div></article>`}).join(""):'<div class="empty-state">No categories yet. Add your first category.</div>';
  }
  function renderSuppliers(){
    $("suppliersTable").innerHTML=state.suppliers.length?state.suppliers.map(s=>`<tr><td><strong>${esc(s.name)}</strong></td><td>${esc(s.contact||"—")}</td><td>${esc(s.email||"—")}</td><td>${esc(s.phone||"—")}</td><td>${state.products.filter(p=>p.supplier===s.id).length}</td><td><div class="row-actions"><button class="small-btn" data-edit-supplier="${s.id}">Edit</button><button class="small-btn danger" data-delete-supplier="${s.id}">Delete</button></div></td></tr>`).join(""):'<tr><td colspan="6" class="empty-row">No suppliers added yet.</td></tr>';
  }
  function renderTransactions(){
    const q=($("transactionSearch")?.value||"").toLowerCase(), type=$("transactionType")?.value||"";
    const list=[...state.transactions].filter(t=>(!q||[productName(t),t.reference,t.note].join(" ").toLowerCase().includes(q))&&(!type||t.type===type)).sort((a,b)=>b.date.localeCompare(a.date)||b.createdAt-a.createdAt);
    $("transactionsTable").innerHTML=list.length?list.map(t=>`<tr><td><strong>${esc(productName(t))}</strong></td><td><span class="pill ${t.type}">Stock ${t.type}</span></td><td>${t.quantity}</td><td>${dateText(t.date)}</td><td>${esc(t.reference||"—")}</td><td>${esc(t.note||"—")}</td></tr>`).join(""):'<tr><td colspan="6" class="empty-row">No matching transactions.</td></tr>';
  }
  function renderReports(){
    const ps=state.products, units=ps.reduce((a,p)=>a+p.stock,0), val=ps.reduce((a,p)=>a+p.stock*p.cost,0);
    $("reportValue").textContent=money(val);$("reportAverage").textContent=ps.length?(units/ps.length).toFixed(1):"0";$("reportOut").textContent=ps.filter(p=>p.stock===0).length;$("reportSuppliers").textContent=state.suppliers.length;
    $("reportTable").innerHTML=state.categories.map(c=>{const list=ps.filter(p=>p.category===c);return `<tr><td>${esc(c)}</td><td>${list.length}</td><td>${list.reduce((a,p)=>a+p.stock,0)}</td><td>${money(list.reduce((a,p)=>a+p.stock*p.cost,0))}</td></tr>`}).join("")||'<tr><td colspan="4" class="empty-row">No report data available.</td></tr>';
  }
  function refreshCategoryFilter(){const select=$("categoryFilter"),old=select.value;select.innerHTML='<option value="">All categories</option>'+state.categories.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join("");select.value=state.categories.includes(old)?old:"";}
  function field(name,label,type="text",value="",opts={}){const id="f_"+name;let control;if(type==="select")control=`<select id="${id}" name="${name}" ${opts.required===false?"":"required"}>${(opts.options||[]).map(o=>`<option value="${esc(o.value)}" ${String(o.value)===String(value)?"selected":""}>${esc(o.label)}</option>`).join("")}</select>`;else if(type==="textarea")control=`<textarea id="${id}" name="${name}" placeholder="${esc(opts.placeholder||"")}">${esc(value)}</textarea>`;else control=`<input id="${id}" name="${name}" type="${type}" value="${esc(value)}" placeholder="${esc(opts.placeholder||"")}" ${opts.min!==undefined?`min="${opts.min}"`:""} ${opts.step?`step="${opts.step}"`:""} ${opts.required===false?"":"required"} />`;return `<div class="form-field ${opts.full?"full":""}"><label for="${id}">${label}</label>${control}</div>`;}
  function openModal(title,fields,submit,initial={}){
    modalState={submit,initial};$("modalTitle").textContent=title;$("modalFields").innerHTML=fields;$("modalBackdrop").classList.add("open");$("modalBackdrop").setAttribute("aria-hidden","false");setTimeout(()=>$("modalFields").querySelector("input,select,textarea")?.focus(),30);
  }
  function closeModal(){$("modalBackdrop").classList.remove("open");$("modalBackdrop").setAttribute("aria-hidden","true");modalState=null;}
  function productFields(p={}){
    const categoryOptions=state.categories.map(c=>({value:c,label:c})), supplierOptions=[{value:"",label:"No supplier"},...state.suppliers.map(s=>({value:s.id,label:s.name}))];
    return field("name","Product name","text",p.name||"")+field("sku","SKU","text",p.sku||"")+field("category","Category","select",p.category||state.categories[0],{options:categoryOptions})+field("supplier","Supplier","select",p.supplier||"",{options:supplierOptions,required:false})+field("cost","Unit cost (₹)","number",p.cost??0,{min:0,step:"0.01"})+field("price","Selling price (₹)","number",p.price??0,{min:0,step:"0.01"})+field("stock","Opening stock","number",p.stock??0,{min:0,step:"1"})+field("reorder","Reorder level","number",p.reorder??5,{min:0,step:"1"});
  }
  function openProduct(id){const p=state.products.find(x=>x.id===id);openModal(p?"Edit product":"Add product",productFields(p||{}),data=>{
    const clean={name:data.name.trim(),sku:data.sku.trim(),category:data.category,supplier:data.supplier,cost:Number(data.cost),price:Number(data.price),stock:Number(data.stock),reorder:Number(data.reorder)};
    if(!clean.name||!clean.sku)throw Error("Product name and SKU are required.");
    if(state.products.some(x=>x.sku.toLowerCase()===clean.sku.toLowerCase()&&x.id!==id))throw Error("That SKU is already in use.");
    if(Object.values(clean).some(v=>typeof v==="number"&&(!Number.isFinite(v)||v<0)))throw Error("Enter valid non-negative numbers.");
    if(id){const old=state.products.find(x=>x.id===id);if(clean.stock!==old.stock){const diff=clean.stock-old.stock;state.transactions.push({id:uid("txn"),productId:id,type:diff>0?"in":"out",quantity:Math.abs(diff),date:todayISO(),reference:"MANUAL-EDIT",note:"Stock adjusted while editing product",createdAt:Date.now()});}Object.assign(old,clean);}else{const newId=uid("p");state.products.push({id:newId,...clean});if(clean.stock>0)state.transactions.push({id:uid("txn"),productId:newId,type:"in",quantity:clean.stock,date:todayISO(),reference:"OPENING",note:"Opening stock",createdAt:Date.now()});}
    save();closeModal();render();showToast(id?"Product updated":"Product added");
  });
  }
  function openCategory(){openModal("Add category",field("name","Category name","text","",{full:true}),d=>{const name=d.name.trim();if(!name)throw Error("Enter a category name.");if(state.categories.some(c=>c.toLowerCase()===name.toLowerCase()))throw Error("Category already exists.");state.categories.push(name);save();closeModal();render();showToast("Category added");});}
  function openSupplier(id){const s=state.suppliers.find(x=>x.id===id);openModal(s?"Edit supplier":"Add supplier",field("name","Supplier name","text",s?.name||"")+field("contact","Contact person","text",s?.contact||"")+field("email","Email","email",s?.email||"")+field("phone","Phone","tel",s?.phone||""),d=>{if(!d.name.trim())throw Error("Supplier name is required.");if(s)Object.assign(s,d);else state.suppliers.push({id:uid("sup"),...d});save();closeModal();render();showToast(s?"Supplier updated":"Supplier added");});}
  function openTransaction(){if(!state.products.length)throw Error("Add a product before recording stock movement.");openModal("Record stock movement",field("productId","Product","select",state.products[0].id,{options:state.products.map(p=>({value:p.id,label:`${p.name} (${p.stock} in stock)`}))})+field("type","Movement type","select","in",{options:[{value:"in",label:"Stock in — add units"},{value:"out",label:"Stock out — remove units"}]})+field("quantity","Quantity","number",1,{min:1,step:"1"})+field("date","Date","date",todayISO())+field("reference","Reference","text","",{required:false,placeholder:"e.g. PO-1042"})+field("note","Note","textarea","",{required:false,full:true}),d=>{
    const p=state.products.find(x=>x.id===d.productId),qty=Number(d.quantity);if(!p)throw Error("Select a valid product.");if(!Number.isInteger(qty)||qty<=0)throw Error("Quantity must be a positive whole number.");if(d.type==="out"&&qty>p.stock)throw Error(`Only ${p.stock} units are available.`);
    p.stock+=d.type==="in"?qty:-qty;state.transactions.push({id:uid("txn"),productId:p.id,type:d.type,quantity:qty,date:d.date||todayISO(),reference:d.reference.trim(),note:d.note.trim(),createdAt:Date.now()});save();closeModal();render();showToast(`Stock ${d.type==="in"?"added":"removed"} successfully`);
  });}
  function deleteProduct(id){const p=state.products.find(x=>x.id===id);if(!p)return;if(!confirm(`Delete "${p.name}"? Its transaction history will remain.`))return;state.transactions.forEach(t=>{if(t.productId===id)t.productName=p.name;});state.products=state.products.filter(x=>x.id!==id);save();render();showToast("Product deleted");}
  function deleteSupplier(id){const s=state.suppliers.find(x=>x.id===id);if(!s)return;if(state.products.some(p=>p.supplier===id)){alert("This supplier is assigned to products. Edit those products first.");return;}if(!confirm(`Delete supplier "${s.name}"?`))return;state.suppliers=state.suppliers.filter(x=>x.id!==id);save();render();showToast("Supplier deleted");}
  function deleteCategory(name){if(state.products.some(p=>p.category===name)){alert("Move or delete products in this category before removing it.");return;}if(!confirm(`Remove category "${name}"?`))return;state.categories=state.categories.filter(c=>c!==name);save();render();showToast("Category removed");}
  function exportCSV(){
    const headers=["Name","SKU","Category","Supplier","Unit Cost INR","Selling Price INR","Stock","Reorder Level","Inventory Value INR"];
    const rows=state.products.map(p=>[p.name,p.sku,p.category,supplierName(p.supplier),p.cost,p.price,p.stock,p.reorder,p.cost*p.stock]);
    const csv=[headers,...rows].map(row=>row.map(v=>`"${String(v??"").replace(/"/g,'""')}"`).join(",")).join("\r\n");
    const blob=new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8;"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=`stockpilot-inventory-${todayISO()}.csv`;document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);showToast("Inventory CSV exported");
  }
  document.querySelectorAll(".nav-link").forEach(b=>b.addEventListener("click",()=>navigate(b.dataset.view)));
  document.addEventListener("click",e=>{
    const action=e.target.closest("[data-action]")?.dataset.action;if(action){try{if(action==="edit-admin")openAdmin();if(action==="add-product")openProduct();if(action==="add-category")openCategory();if(action==="add-supplier")openSupplier();if(action==="add-transaction")openTransaction();}catch(err){showToast(err.message);}return;}
    const link=e.target.closest("[data-view-link]")?.dataset.viewLink;if(link){navigate(link);return;}
    const editP=e.target.closest("[data-edit-product]")?.dataset.editProduct;if(editP){openProduct(editP);return;}
    const delP=e.target.closest("[data-delete-product]")?.dataset.deleteProduct;if(delP){deleteProduct(delP);return;}
    const editS=e.target.closest("[data-edit-supplier]")?.dataset.editSupplier;if(editS){openSupplier(editS);return;}
    const delS=e.target.closest("[data-delete-supplier]")?.dataset.deleteSupplier;if(delS){deleteSupplier(delS);return;}
    const delC=e.target.closest("[data-delete-category]")?.dataset.deleteCategory;if(delC){deleteCategory(delC);return;}
  });
  $("modalForm").addEventListener("submit",e=>{e.preventDefault();if(!modalState)return;const data=Object.fromEntries(new FormData(e.currentTarget).entries());try{modalState.submit(data);}catch(err){showToast(err.message||"Please check the entered details.");}});
  $("closeModal").addEventListener("click",closeModal);$("cancelModal").addEventListener("click",closeModal);$("modalBackdrop").addEventListener("click",e=>{if(e.target===$("modalBackdrop"))closeModal();});
  document.addEventListener("keydown",e=>{if(e.key==="Escape")closeModal();if((e.key==="Enter"||e.key===" ")&&e.target.matches?.('[data-action="edit-admin"]')){e.preventDefault();e.target.click();}});
  $("productSearch").addEventListener("input",renderProducts);$("categoryFilter").addEventListener("change",renderProducts);$("stockFilter").addEventListener("change",renderProducts);
  $("transactionSearch").addEventListener("input",renderTransactions);$("transactionType").addEventListener("change",renderTransactions);
  $("exportTop").addEventListener("click",exportCSV);$("exportReport").addEventListener("click",exportCSV);$("mobileMenu").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
  $("today").textContent=new Date().toLocaleDateString("en-IN",{weekday:"short",day:"numeric",month:"short",year:"numeric"});
  render();
})();