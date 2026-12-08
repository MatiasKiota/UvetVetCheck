
const STORE = "vetcheck_local_v1";

const DEFAULT_PEOPLE = [
  {
    id:"joao",
    name:"João",
    role:"Estagiário da manhã",
    pin:"1234",
    tasks:[
      "Realizar eletrocardiogramas",
      "Realizar coleta de sangue para exames pré-operatórios",
      "Auxiliar nos exames necessários, conforme orientação veterinária",
      "Identificar os tubos com nome do paciente, tutor e tipo de exame",
      "Auxiliar os veterinários nos consultórios",
      "Auxiliar o veterinário cirurgião nos procedimentos",
      "Acompanhar os pacientes na internação",
      "Verificar frequentemente as condições dos animais nas baias",
      "Observar vômitos, desconfortos ou alterações e comunicar ao veterinário",
      "Realizar limpeza das baias quando necessário",
      "Limpar os instrumentais cirúrgicos após utilização",
      "Preparar materiais para esterilização",
      "Organizar instrumentais esterilizados",
      "Realizar ciclos da autoclave conforme protocolo da clínica",
      "Conferir materiais para as próximas cirurgias e comunicar faltas ou danos"
    ]
  },
  {
    id:"debora",
    name:"Débora",
    role:"Estagiária da tarde",
    pin:"1234",
    tasks:[
      "Conferir se todos os exames pré-operatórios foram realizados",
      "Verificar se os resultados dos exames estão disponíveis",
      "Conferir resultados e encaminhar alterações ao veterinário",
      "Imprimir exames para os dias de cirurgia",
      "Organizar exames na recepção para entrega aos tutores",
      "Controlar o estoque e atualizar as movimentações",
      "Registrar produtos e materiais retirados",
      "Conferir quantidades e identificar produtos próximos do fim",
      "Elaborar lista de materiais necessários e encaminhar à Dra.",
      "Repor materiais em todos os consultórios",
      "Auxiliar o veterinário cirurgião nos procedimentos da tarde",
      "Auxiliar os veterinários nos atendimentos e consultas",
      "Acompanhar pacientes internados e comunicar alterações",
      "Auxiliar na organização e limpeza das baias",
      "Preparar receituários conforme prescrição e conferência veterinária",
      "Organizar a liberação dos pacientes e auxiliar na entrega aos tutores",
      "Explicar orientações de pós-operatório, medicações e retornos conforme orientação veterinária"
    ]
  },
  {
    id:"mari",
    name:"Mari",
    role:"Recepcionista da manhã",
    pin:"1234",
    tasks:[
      "Realizar atendimento presencial e por mensagens",
      "Responder as mensagens recebidas e acompanhar conversas pendentes",
      "Não deixar tutores sem retorno ou conversas esquecidas",
      "Consultar valores e orçamentos no sistema",
      "Consultar valores e informações da Petlove",
      "Anexar resultados dos exames ao prontuário do paciente",
      "Conferir se os documentos foram anexados corretamente",
      "Acompanhar os exames que chegam à clínica",
      "Organizar documentos da recepção",
      "Conferir os recebimentos do período da manhã",
      "Organizar os valores e realizar o fechamento do caixa da manhã"
    ]
  },
  {
    id:"emilly",
    name:"Emilly",
    role:"Recepcionista da tarde",
    pin:"1234",
    tasks:[
      "Dar continuidade aos atendimentos presenciais e por mensagens",
      "Responder mensagens e acompanhar conversas pendentes",
      "Não deixar tutores sem retorno ou conversas esquecidas",
      "Consultar valores e orçamentos no sistema",
      "Consultar valores e informações da Petlove",
      "Organizar documentos da recepção",
      "Conferir os recebimentos do período da tarde",
      "Identificar possíveis divergências no caixa",
      "Organizar os valores e finalizar o caixa ao término do expediente"
    ]
  }
];

let data = loadData();
let activePerson = null;
let isAdmin = false;
let currentTab = "people";
let editingProtocolId = null;

const WEEKDAYS = ["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"];

function loadData(){
  try {
    const saved = JSON.parse(localStorage.getItem(STORE));

    if(saved && Array.isArray(saved.people)){
      saved.people.forEach(person => {
        person.tasks = (person.tasks || []).map(task =>
          typeof task === "string"
            ? {text:task,days:[0,1,2,3,4,5,6]}
            : {
                text:String(task.text || ""),
                days:Array.isArray(task.days)
                  ? task.days
                  : [0,1,2,3,4,5,6]
              }
        );
      });

      if(!Array.isArray(saved.submissions)) saved.submissions = [];
      if(!Array.isArray(saved.protocols)) saved.protocols = [];
      if(!saved.adminPin) saved.adminPin = "uvet2026";

      localStorage.setItem(STORE,JSON.stringify(saved));
      return saved;
    }
  } catch(e){
    console.error("Não foi possível carregar os dados locais:",e);
  }

  const initial = {
    people:DEFAULT_PEOPLE.map(person => ({
      ...person,
      tasks:person.tasks.map(text => ({
        text,
        days:[0,1,2,3,4,5,6]
      }))
    })),
    adminPin:"uvet2026",
    submissions:[],
    protocols:[]
  };

  localStorage.setItem(STORE,JSON.stringify(initial));
  return initial;
}

function persist(){
  localStorage.setItem(STORE,JSON.stringify(data));
}

function todayKey(){
  const d = new Date();

  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
}

function todayDay(){
  return new Date().getDay();
}

function esc(s){
  return String(s ?? "").replace(/[&<>"']/g,c=>({
    "&":"&amp;",
    "<":"&lt;",
    ">":"&gt;",
    '"':"&quot;",
    "'":"&#39;"
  }[c]));
}

function refreshPeopleSelect(){
  const select = document.querySelector("#person");

  select.innerHTML =
    '<option value="admin">Administrativo</option>' +
    data.people.map(p =>
      `<option value="${esc(p.id)}">${esc(p.name)} — ${esc(p.role)}</option>`
    ).join("");

  const taskSelect = document.querySelector("#taskPerson");

  if(taskSelect){
    taskSelect.innerHTML = data.people.map(p =>
      `<option value="${esc(p.id)}">${esc(p.name)} — ${esc(p.role)}</option>`
    ).join("");
  }
}

function setActiveNavigation(section){
  document.querySelectorAll(".side-link").forEach(button=>{
    button.classList.remove("active");
  });

  const selected = {
    home:"#navHome",
    protocols:"#navProtocols",
    admin:"#navAdmin"
  }[section];

  if(selected){
    document.querySelector(selected)?.classList.add("active");
  }
}

function hideMainSections(){
  document.querySelector("#employeeView").classList.add("hidden");
  document.querySelector("#adminView").classList.add("hidden");
  document.querySelector("#protocolView").classList.add("hidden");
}

function showApp(){
  document.querySelector("#loginScreen").classList.add("hidden");
  document.querySelector("#appScreen").classList.remove("hidden");
  document.querySelector("#logout").classList.remove("hidden");
  document.querySelector("#navAdmin").classList.toggle("hidden",!isAdmin);

  document.querySelector("#welcome").textContent =
    isAdmin ? "Olá, Administração!" : `Olá, ${activePerson.name}!`;

  document.querySelector("#subWelcome").textContent =
    isAdmin
      ? "Gerencie a equipe, tarefas, protocolos e registros deste computador."
      : "Confira suas atividades e consulte os protocolos da clínica.";

  document.querySelector("#roleBadge").textContent =
    isAdmin ? "Acesso administrativo" : activePerson.role;

  hideMainSections();

  if(isAdmin){
    document.querySelector("#heading").textContent = "Painel administrativo";
    document.querySelector("#adminView").classList.remove("hidden");
    setActiveNavigation("admin");

    refreshPeopleSelect();
    renderPeople();
    renderHistory();
  } else {
    document.querySelector("#heading").textContent = "Meu checklist";
    document.querySelector("#employeeView").classList.remove("hidden");
    setActiveNavigation("home");

    renderChecklist();
  }

  renderPublicProtocols();
}

function getSubmission(personId,date=todayKey()){
  return data.submissions.find(s =>
    s.personId === personId && s.date === date
  );
}

/* LOGIN E NAVEGAÇÃO */

document.querySelector("#loginForm").addEventListener("submit",e=>{
  e.preventDefault();

  const id = document.querySelector("#person").value;
  const pin = document.querySelector("#pin").value;

  if(id === "admin"){
    if(pin !== data.adminPin){
      document.querySelector("#loginError").textContent =
        "Senha administrativa incorreta.";
      return;
    }

    isAdmin = true;
    activePerson = null;
  } else {
    const person = data.people.find(p=>p.id===id);

    if(!person || pin !== person.pin){
      document.querySelector("#loginError").textContent =
        "Senha incorreta.";
      return;
    }

    activePerson = person;
    isAdmin = false;
  }

  document.querySelector("#loginError").textContent = "";
  document.querySelector("#pin").value = "";

  showApp();
});

document.querySelector("#logout").addEventListener("click",()=>{
  activePerson = null;
  isAdmin = false;

  document.querySelector("#appScreen").classList.add("hidden");
  document.querySelector("#loginScreen").classList.remove("hidden");
  document.querySelector("#logout").classList.add("hidden");
  document.querySelector("#navAdmin").classList.add("hidden");
  document.querySelector("#heading").textContent = "Bem-vinda ao VetCheck";

  setActiveNavigation("home");
});

document.querySelector("#navHome").addEventListener("click",()=>{
  if(!activePerson && !isAdmin) return;

  hideMainSections();
  setActiveNavigation("home");

  if(isAdmin){
    document.querySelector("#heading").textContent = "Painel administrativo";
    document.querySelector("#adminView").classList.remove("hidden");
    switchTab(currentTab);
  } else {
    document.querySelector("#heading").textContent = "Meu checklist";
    document.querySelector("#employeeView").classList.remove("hidden");
    renderChecklist();
  }
});

document.querySelector("#navAdmin").addEventListener("click",()=>{
  if(!isAdmin) return;

  hideMainSections();
  document.querySelector("#adminView").classList.remove("hidden");
  document.querySelector("#heading").textContent = "Painel administrativo";

  setActiveNavigation("admin");
  switchTab(currentTab);
});

document.querySelector("#navProtocols").addEventListener("click",()=>{
  if(!activePerson && !isAdmin) return;

  hideMainSections();
  document.querySelector("#protocolView").classList.remove("hidden");
  document.querySelector("#heading").textContent = "Protocolos veterinários";

  setActiveNavigation("protocols");
  renderPublicProtocols();
});

/* CHECKLIST DO FUNCIONÁRIO */

function renderChecklist(){
  if(!activePerson) return;

  const saved = getSubmission(activePerson.id);
  const checks = saved?.checks || {};

  document.querySelector("#workDate").textContent =
    new Date().toLocaleDateString("pt-BR",{
      weekday:"long",
      day:"2-digit",
      month:"long",
      year:"numeric"
    });

  document.querySelector("#notes").value = saved?.notes || "";

  const list = document.querySelector("#checklist");

  const todaysTasks = activePerson.tasks
    .map((task,index)=>({task,index}))
    .filter(item=>item.task.days.includes(todayDay()));

  list.innerHTML = todaysTasks.length
    ? todaysTasks.map(({task,index})=>`
        <div class="task ${checks[index] ? "done" : ""}">
          <input type="checkbox"
            id="c${index}"
            data-index="${index}"
            ${checks[index] ? "checked" : ""}>
          <label for="c${index}">${esc(task.text)}</label>
        </div>
      `).join("")
    : '<div class="empty-day">Nenhuma tarefa programada para hoje. Aproveite o dia!</div>';

  list.querySelectorAll("input").forEach(el=>{
    el.addEventListener("change",()=>{
      el.parentElement.classList.toggle("done",el.checked);
      updateProgress();
    });
  });

  document.querySelector("#saveStatus").textContent = "";
  updateProgress();
}

function updateProgress(){
  const all = [...document.querySelectorAll("#checklist input")];
  const done = all.filter(x=>x.checked).length;

  document.querySelector("#progressText").textContent =
    `${done} de ${all.length} concluídas`;
}

document.querySelector("#saveChecklist").addEventListener("click",()=>{
  if(!activePerson) return;

  const checks = {};

  document.querySelectorAll("#checklist input").forEach(el=>{
    checks[el.dataset.index] = el.checked;
  });

  const todaysTasks = activePerson.tasks
    .map((task,index)=>({index,text:task.text}))
    .filter(item=>activePerson.tasks[item.index].days.includes(todayDay()));

  const record = {
    personId:activePerson.id,
    personName:activePerson.name,
    role:activePerson.role,
    date:todayKey(),
    savedAt:new Date().toISOString(),
    checks,
    taskSnapshot:todaysTasks,
    checksByTask:todaysTasks.map(item=>({
      text:item.text,
      done:!!checks[item.index]
    })),
    notes:document.querySelector("#notes").value
  };

  const idx = data.submissions.findIndex(s =>
    s.personId === record.personId && s.date === record.date
  );

  if(idx >= 0) data.submissions[idx] = record;
  else data.submissions.push(record);

  persist();

  document.querySelector("#saveStatus").textContent =
    "Checklist salvo neste computador.";
});

/* ABAS ADMINISTRATIVAS */

document.querySelectorAll(".tab").forEach(button=>{
  button.addEventListener("click",()=>{
    switchTab(button.dataset.tab);
  });
});

function switchTab(tab){
  if(!isAdmin) return;

  currentTab = tab;

  document.querySelectorAll(".tab").forEach(button=>{
    button.classList.toggle("active",button.dataset.tab===tab);
  });

  document.querySelectorAll(".tab-content").forEach(content=>{
    content.classList.add("hidden");
  });

  const target = document.querySelector(`#tab-${tab}`);

  if(target) target.classList.remove("hidden");

  if(tab==="people") renderPeople();

  if(tab==="tasks"){
    refreshPeopleSelect();
    renderTaskEditor();
  }

  if(tab==="history"){
    renderHistory();
    initReportMonth();
  }

  if(tab==="protocols") renderAdminProtocols();
}

/* FUNCIONÁRIOS */

function renderPeople(){
  document.querySelector("#peopleList").innerHTML = data.people.map(p=>`
    <div class="person-row" data-id="${esc(p.id)}">
      <div>
        <strong>${esc(p.name)}</strong>
        <small>${esc(p.role)}</small>
      </div>
      <div>
        <small>E-mail: ${esc(p.email || "não informado")}</small><br>
        <small>Senha local: ${esc(p.pin)}</small>
      </div>
      <div>
        <button class="secondary small" data-edit="${esc(p.id)}">Editar</button>
        <button class="danger-button" data-delete="${esc(p.id)}">Excluir</button>
      </div>
    </div>
  `).join("");

  document.querySelectorAll("[data-edit]").forEach(button=>{
    button.addEventListener("click",()=>editPerson(button.dataset.edit));
  });

  document.querySelectorAll("[data-delete]").forEach(button=>{
    button.addEventListener("click",()=>{
      const person = data.people.find(p=>p.id===button.dataset.delete);
      if(!person) return;

      if(confirm(`Excluir o perfil de ${person.name}? O histórico antigo será mantido.`)){
        data.people = data.people.filter(p=>p.id!==person.id);
        persist();
        refreshPeopleSelect();
        renderPeople();
      }
    });
  });
}

function editPerson(id){
  const person = data.people.find(p=>p.id===id);
  if(!person) return;

  const name = prompt("Nome do funcionário:",person.name);
  if(name===null) return;

  const role = prompt("Função:",person.role);
  if(role===null) return;

  const email = prompt("E-mail (opcional):",person.email || "");
  if(email===null) return;

  const pin = prompt("Senha local (mínimo 4 caracteres):",person.pin);
  if(pin===null) return;

  if(!name.trim() || pin.length<4){
    alert("Informe um nome e uma senha com pelo menos 4 caracteres.");
    return;
  }

  Object.assign(person,{
    name:name.trim(),
    role:role.trim(),
    email:email.trim(),
    pin
  });

  persist();
  renderPeople();
  refreshPeopleSelect();
}

document.querySelector("#addPerson").addEventListener("click",()=>{
  const name = prompt("Nome do novo funcionário:");
  if(!name?.trim()) return;

  const role = prompt("Função:","Funcionário");
  if(role===null) return;

  const id = "p_" + Date.now();

  data.people.push({
    id,
    name:name.trim(),
    role:role.trim(),
    email:"",
    pin:"1234",
    tasks:[]
  });

  persist();
  refreshPeopleSelect();
  renderPeople();

  alert("Perfil criado. A senha inicial é 1234. Edite o perfil para alterá-la.");
});

/* TAREFAS E PROGRAMAÇÃO SEMANAL */

document.querySelector("#taskPerson").addEventListener("change",renderTaskEditor);

function renderTaskEditor(){
  const person = data.people.find(p=>
    p.id===document.querySelector("#taskPerson").value
  );

  if(!person) return;

  document.querySelector("#taskEditor").innerHTML = person.tasks.map((task,index)=>`
    <div class="edit-task schedule-task">
      <input data-task-index="${index}"
        value="${esc(task.text)}"
        aria-label="Descrição da tarefa">

      <div class="weekday-picker">
        <span class="weekday-label">Dias da semana:</span>
        ${WEEKDAYS.map((day,dayIndex)=>`
          <label class="weekday-option">
            <input type="checkbox"
              data-task-day="${index}"
              value="${dayIndex}"
              ${task.days.includes(dayIndex) ? "checked" : ""}>
            <span>${day}</span>
          </label>
        `).join("")}
      </div>

      <div class="schedule-actions">
        <button type="button" class="secondary tiny" data-all-days="${index}">Todos os dias</button>
        <button type="button" class="danger-button" data-remove-task="${index}">Remover</button>
      </div>
    </div>
  `).join("");

  document.querySelectorAll("[data-task-index]").forEach(input=>{
    input.addEventListener("change",()=>{
      person.tasks[Number(input.dataset.taskIndex)].text = input.value.trim();
      persist();
    });
  });

  document.querySelectorAll("[data-task-day]").forEach(input=>{
    input.addEventListener("change",()=>{
      const index = Number(input.dataset.taskDay);
      const task = person.tasks[index];

      task.days = [
        ...document.querySelectorAll(`[data-task-day="${index}"]:checked`)
      ].map(el=>Number(el.value));

      persist();
    });
  });

  document.querySelectorAll("[data-all-days]").forEach(button=>{
    button.addEventListener("click",()=>{
      const index = Number(button.dataset.allDays);
      person.tasks[index].days = [0,1,2,3,4,5,6];

      persist();
      renderTaskEditor();
    });
  });

  document.querySelectorAll("[data-remove-task]").forEach(button=>{
    button.addEventListener("click",()=>{
      const index = Number(button.dataset.removeTask);
      person.tasks.splice(index,1);

      persist();
      renderTaskEditor();
    });
  });
}

document.querySelector("#newTaskForm").addEventListener("submit",e=>{
  e.preventDefault();

  const person = data.people.find(p=>
    p.id===document.querySelector("#taskPerson").value
  );

  const value = document.querySelector("#newTask").value.trim();

  if(person && value){
    person.tasks.push({
      text:value,
      days:[0,1,2,3,4,5,6]
    });

    persist();
    document.querySelector("#newTask").value = "";
    renderTaskEditor();
  }
});

/* HISTÓRICO DE CHECKLISTS */

function renderHistory(){
  const box = document.querySelector("#historyList");

  if(!data.submissions.length){
    box.innerHTML = '<p class="muted">Nenhum checklist foi salvo ainda.</p>';
    return;
  }

  box.innerHTML = [...data.submissions]
    .sort((a,b)=>b.date.localeCompare(a.date))
    .map(submission=>{
      const snapshot = snapshotForSubmission(
        submission,
        data.people.find(p=>p.id===submission.personId)
      );

      const done = snapshot.filter(item=>item.done).length;

      const taskList = snapshot.length
        ? `<ul>${snapshot.map(item=>`
            <li>${item.done ? "✓" : "○"} ${esc(item.text)}</li>
          `).join("")}</ul>`
        : "";

      return `
        <details class="history-card">
          <summary>
            ${esc(submission.date.split("-").reverse().join("/"))}
            • ${esc(submission.personName)}
            — ${done} de ${snapshot.length} concluídas
          </summary>
          ${taskList}
          <p>${esc(submission.notes || "Sem observações.")}</p>
        </details>
      `;
    }).join("");
}

/* RELATÓRIO MENSAL — NOVO MODELO */

function initReportMonth(){
  const field = document.querySelector("#reportMonth");

  if(field && !field.value){
    const now = new Date();

    field.value =
      `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}`;
  }
}

function monthDates(monthValue){
  const [year,month] = monthValue.split("-").map(Number);
  const dates = [];
  const total = new Date(year,month,0).getDate();

  for(let day=1;day<=total;day++){
    const d = new Date(year,month-1,day);

    dates.push({
      key:`${year}-${String(month).padStart(2,"0")}-${String(day).padStart(2,"0")}`,
      weekday:d.getDay()
    });
  }

  return dates;
}

function snapshotForSubmission(submission,person){
  if(Array.isArray(submission.checksByTask)){
    return submission.checksByTask.map(item=>({
      text:String(item.text || "Tarefa"),
      done:!!item.done
    }));
  }

  if(Array.isArray(submission.taskSnapshot)){
    return submission.taskSnapshot.map(item=>({
      text:String(item.text || "Tarefa"),
      done:!!submission.checks?.[item.index]
    }));
  }

  // Compatibilidade com registros antigos que não possuem snapshot.
  return (person?.tasks || [])
    .map((task,index)=>({task,index}))
    .filter(item=>item.task.days.includes(
      new Date(`${submission.date}T12:00:00`).getDay()
    ))
    .map(item=>({
      text:item.task.text,
      done:!!submission.checks?.[item.index]
    }));
}

function getReportDates(monthValue){
  const dates = monthDates(monthValue);
  const today = todayKey();
  const currentMonth = today.slice(0,7);

  // Não considera datas futuras como checklists não preenchidos.
  if(monthValue === currentMonth){
    return dates.filter(day=>day.key<=today);
  }

  // Um mês futuro ainda não possui dias avaliáveis.
  if(monthValue > currentMonth){
    return [];
  }

  return dates;
}

function buildMonthlyReport(monthValue){
  if(!/^\d{4}-\d{2}$/.test(monthValue || "")){
    return null;
  }

  const dates = getReportDates(monthValue);

  const monthSubs = data.submissions.filter(s=>
    s.date?.startsWith(monthValue)
  );

  const results = data.people.map(person=>{
    const personSubs = monthSubs.filter(s=>
      s.personId===person.id
    );

    const byDate = new Map(personSubs.map(s=>[s.date,s]));

    let planned = 0;
    let completed = 0;
    let notDone = 0;
    let noRecord = 0;
    let missingDays = 0;
    let submittedDays = 0;

    const taskStats = new Map();
    const missingDates = [];

    function getTaskStat(text){
      if(!taskStats.has(text)){
        taskStats.set(text,{
          text,
          planned:0,
          completed:0,
          notDone:0,
          noRecord:0
        });
      }

      return taskStats.get(text);
    }

    dates.forEach(day=>{
      const submission = byDate.get(day.key);

      if(submission){
        submittedDays++;

        const snapshot = snapshotForSubmission(submission,person);

        snapshot.forEach(item=>{
          planned++;

          const stat = getTaskStat(item.text);
          stat.planned++;

          if(item.done){
            completed++;
            stat.completed++;
          } else {
            notDone++;
            stat.notDone++;
          }
        });

        return;
      }

      const scheduledTasks = person.tasks.filter(task=>
        task.days.includes(day.weekday)
      );

      if(scheduledTasks.length){
        missingDays++;
        missingDates.push(day.key);

        scheduledTasks.forEach(task=>{
          planned++;
          noRecord++;

          const stat = getTaskStat(task.text);
          stat.planned++;
          stat.noRecord++;
        });
      }
    });

    const taskList = [...taskStats.values()]
      .sort((a,b)=>
        b.notDone-a.notDone ||
        b.noRecord-a.noRecord ||
        a.text.localeCompare(b.text,"pt-BR")
      );

    const tasksWithNotDone = taskList.filter(task=>task.notDone>0);

    return {
      person,
      planned,
      completed,
      notDone,
      noRecord,
      missingDays,
      submittedDays,
      taskList,
      tasksWithNotDone,
      missingDates
    };
  });

  const totals = results.reduce((acc,r)=>({
    planned:acc.planned+r.planned,
    completed:acc.completed+r.completed,
    notDone:acc.notDone+r.notDone,
    noRecord:acc.noRecord+r.noRecord,
    missingDays:acc.missingDays+r.missingDays
  }),{
    planned:0,
    completed:0,
    notDone:0,
    noRecord:0,
    missingDays:0
  });

  return {
    monthValue,
    results,
    totals,
    evaluatedDays:dates.length
  };
}

function formatDate(dateKey){
  const [year,month,day] = dateKey.split("-").map(Number);
  const date = new Date(year,month-1,day);

  const weekday = date.toLocaleDateString("pt-BR",{
    weekday:"long"
  });

  return `${String(day).padStart(2,"0")}/${String(month).padStart(2,"0")} — ${weekday}`;
}

function reportEmployeeMarkup(r){
  const taskRows = r.taskList.length
    ? r.taskList.map(task=>`
        <tr>
          <td>${esc(task.text)}</td>
          <td>${task.planned}</td>
          <td>${task.completed}</td>
          <td>${task.notDone}</td>
          <td>${task.noRecord}</td>
        </tr>
      `).join("")
    : '<tr><td colspan="5">Nenhuma atividade prevista no período.</td></tr>';

  const pendingTasks = r.tasksWithNotDone.length
    ? r.tasksWithNotDone.map(task=>`
        <li>
          <span>${esc(task.text)}</span>
          <b>${task.notDone} ${task.notDone===1 ? "vez" : "vezes"}</b>
        </li>
      `).join("")
    : '<li class="no-missed">Nenhuma atividade ficou desmarcada nos checklists preenchidos.</li>';

  const missingDays = r.missingDates.length
    ? `
      <ul class="missing-date-list">
        ${r.missingDates.map(date=>`
          <li>${esc(formatDate(date))}</li>
        `).join("")}
      </ul>
    `
    : '<p class="no-missed">Todos os dias previstos tiveram checklist preenchido.</p>';

  return `
    <article class="employee-report-card">
      <div class="employee-report-title">
        <div>
          <h4>${esc(r.person.name)}</h4>
          <p>${esc(r.person.role)}</p>
        </div>
      </div>

      <div class="report-metrics">
        <div>
          <strong>${r.planned}</strong>
          <span>Atividades previstas</span>
        </div>
        <div>
          <strong>${r.completed}</strong>
          <span>Realizadas</span>
        </div>
        <div>
          <strong>${r.notDone}</strong>
          <span>Não realizadas</span>
        </div>
        <div>
          <strong>${r.noRecord}</strong>
          <span>Sem registro</span>
        </div>
      </div>

      <div class="most-missed">
        <h5>Atividades não realizadas no mês</h5>
        <ol>${pendingTasks}</ol>
      </div>

      <div class="most-missed">
        <h5>Dias sem preenchimento do checklist (${r.missingDays})</h5>
        ${missingDays}
      </div>
