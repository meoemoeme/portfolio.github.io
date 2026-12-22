import { For, Show, createMemo, createSignal, onMount } from "solid-js";

type Status = "online" | "offline" | "unknown" | "checking";
type Project = { id: string; name: string; repo: string; description: string; deploy: string; liveUrl: string; stack: string; infra: string; status: Status; checkedAt?: string };
const KEY = "portfolio-console-projects-v1";
const blank = () => ({ name: "", repo: "", description: "", deploy: "", liveUrl: "", stack: "", infra: "" });
const validUrl = (value: string) => { try { const u = new URL(value); return u.protocol === "http:" || u.protocol === "https:"; } catch { return false; } };
const read = (): Project[] => { try { const data = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(data) ? data : []; } catch { return []; } };
const label = (s: Status) => s === "online" ? "온라인" : s === "offline" ? "오프라인" : s === "checking" ? "확인 중" : "확인 필요";

export default function App() {
  const [projects, setProjects] = createSignal<Project[]>([]);
  const [query, setQuery] = createSignal("");
  const [filter, setFilter] = createSignal("all");
  const [modal, setModal] = createSignal(false);
  const [editing, setEditing] = createSignal<string | null>(null);
  const [form, setForm] = createSignal(blank());
  const [toast, setToast] = createSignal("");
  const [busy, setBusy] = createSignal(false);
  let toastTimer: number | undefined;
  onMount(() => setProjects(read()));
  const persist = (items: Project[]) => { setProjects(items); localStorage.setItem(KEY, JSON.stringify(items)); };
  const notify = (message: string) => { setToast(message); window.clearTimeout(toastTimer); toastTimer = window.setTimeout(() => setToast(""), 2600); };
  const visible = createMemo(() => {
    const term = query().trim().toLowerCase();
    return projects().filter(p => (filter() === "all" || (p.status || "unknown") === filter()) &&
      [p.name, p.repo, p.description, p.stack, p.deploy, p.infra].join(" ").toLowerCase().includes(term));
  });
  const openEditor = (p?: Project) => {
    setEditing(p?.id ?? null);
    setForm(p ? { name: p.name, repo: p.repo, description: p.description || "", deploy: p.deploy || "", liveUrl: p.liveUrl || "", stack: p.stack || "", infra: p.infra || "" } : blank());
    setModal(true);
  };
  const saveProject = (e: SubmitEvent) => {
    e.preventDefault();
    const data = form();
    if (!data.name.trim() || !validUrl(data.repo)) { notify("프로젝트 이름과 올바른 GitHub URL을 입력해주세요."); return; }
    if (data.liveUrl && !validUrl(data.liveUrl)) { notify("배포 URL은 http 또는 https 주소여야 합니다."); return; }
    const id = editing();
    if (id) {
      persist(projects().map(p => p.id === id ? { ...p, ...data, status: p.liveUrl === data.liveUrl ? p.status : "unknown" } : p));
      notify("프로젝트를 수정했습니다.");
    } else {
      persist([{ id: crypto.randomUUID(), ...data, status: "unknown" }, ...projects()]);
      notify("프로젝트를 추가했습니다.");
    }
    setModal(false);
  };
  const checkStatus = async (id: string) => {
    const target = projects().find(p => p.id === id);
    if (!target) return;
    if (!target.liveUrl || !validUrl(target.liveUrl)) { notify("배포 URL을 먼저 등록해주세요."); return; }
    persist(projects().map(p => p.id === id ? { ...p, status: "checking" } : p));
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 7000);
    let status: Status = "unknown";
    try {
      const response = await fetch(target.liveUrl, { method: "HEAD", mode: "cors", cache: "no-store", signal: controller.signal });
      status = response.ok ? "online" : "offline";
    } catch (error) {
      status = error instanceof Error && error.name === "AbortError" ? "offline" : "unknown";
    } finally { window.clearTimeout(timer); }
    persist(projects().map(p => p.id === id ? { ...p, status, checkedAt: new Date().toISOString() } : p));
    notify(status === "online" ? "서비스가 정상 응답합니다." : status === "offline" ? "서비스 응답이 없습니다." : "응답을 확인할 수 없습니다. (CORS/네트워크 확인)");
  };
  const checkAll = async () => { setBusy(true); for (const p of [...projects()]) await checkStatus(p.id); setBusy(false); };
  const remove = (p: Project) => {
    if (confirm("“" + p.name + "” 프로젝트를 삭제할까요?")) { persist(projects().filter(x => x.id !== p.id)); notify("프로젝트를 삭제했습니다."); }
  };
  const exportJson = () => {
    const blob = new Blob([JSON.stringify(projects(), null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a");
    a.href = url; a.download = "portfolio-projects.json"; a.click(); URL.revokeObjectURL(url);
  };
  const importJson = async (e: Event) => {
    const input = e.currentTarget as HTMLInputElement; const file = input.files?.[0]; if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data) || !data.every((p: Project) => p.name && validUrl(p.repo))) throw new Error("invalid");
      if (confirm(data.length + "개 프로젝트를 가져오고 현재 목록을 교체할까요?")) {
        persist(data.map((p: Project) => ({ ...p, id: p.id || crypto.randomUUID(), status: "unknown" as Status })));
        notify("프로젝트를 가져왔습니다.");
      }
    } catch { notify("올바른 프로젝트 JSON 파일이 아닙니다."); }
    input.value = "";
  };

  return <main class="shell">
    <header class="top">
      <a class="brand" href="./"><span class="brandmark">P</span><span>PORTFOLIO <i>/ CONSOLE</i></span></a>
      <div class="topright"><span class="subtle">PERSONAL WORKSPACE</span>
        <button class="btn" onClick={exportJson}>내보내기 ↓</button>
        <label class="btn file-button">가져오기 ↑<input type="file" accept="application/json" hidden onChange={importJson}/></label>
      </div>
    </header>
    <section class="hero">
      <div><div class="eyebrow">PROJECT OVERVIEW</div><h1>나의 프로젝트</h1><p>진행한 작업과 배포 상태를 한곳에서 관리합니다.</p></div>
      <button class="btn primary" onClick={() => openEditor()}>＋ 프로젝트 추가</button>
    </section>
    <section class="stats" aria-label="프로젝트 요약">
      <div class="stat"><div class="stat-label">전체 프로젝트</div><div class="stat-value">{projects().length}</div><div class="stat-note">등록된 프로젝트</div></div>
      <div class="stat"><div class="stat-label">온라인</div><div class="stat-value">{projects().filter(p => p.status === "online").length}</div><div class="stat-note">최근 상태 확인 결과</div></div>
      <div class="stat"><div class="stat-label">오프라인</div><div class="stat-value">{projects().filter(p => p.status === "offline").length}</div><div class="stat-note">응답하지 않는 배포 URL</div></div>
    </section>
    <section>
      <div class="toolbar"><div class="toolbar-left">
        <input class="search" value={query()} onInput={e => setQuery(e.currentTarget.value)} placeholder="프로젝트 검색..." aria-label="프로젝트 검색"/>
        <select class="filter" value={filter()} onChange={e => setFilter(e.currentTarget.value)} aria-label="상태 필터">
          <option value="all">모든 상태</option><option value="online">온라인</option><option value="offline">오프라인</option><option value="unknown">확인 필요</option>
        </select><span class="count">{visible().length} projects</span>
      </div><button class="btn" disabled={busy() || projects().length === 0} onClick={checkAll}>↻ 전체 상태 확인</button></div>
      <div class="projects">
        <Show when={visible().length > 0} fallback={<div class="empty"><strong>{projects().length ? "검색 결과가 없습니다." : "등록된 프로젝트가 없습니다."}</strong>{projects().length ? "검색어나 필터를 변경해보세요." : "첫 프로젝트를 추가해 포트폴리오를 관리해보세요."}</div>}>
          <For each={visible()}>{p => <article class="project">
            <div class="project-head"><div class="project-heading"><h2 class="project-title">{p.name}</h2><a class="repo" href={p.repo} target="_blank" rel="noopener noreferrer">{p.repo.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")} ↗</a></div>
              <span class={"status " + (p.status || "unknown")}><i class="dot"/>{label(p.status || "unknown")}</span></div>
            <p class="description">{p.description || "설명이 등록되지 않았습니다."}</p>
            <div class="meta"><For each={(p.stack || "").split(",").map(x => x.trim()).filter(Boolean)}>{tag => <span class="tag">{tag}</span>}</For></div>
            <div class="details"><div><div class="detail-label">배포 방식</div><div class="detail-value">{p.deploy || "미등록"}</div></div><div><div class="detail-label">인프라</div><div class="detail-value">{p.infra || "미등록"}</div></div></div>
            <div class="project-foot"><div>{p.liveUrl ? <a class="live-link" href={p.liveUrl} target="_blank" rel="noopener noreferrer">서비스 열기 ↗</a> : <span class="subtle">배포 URL 미등록</span>}</div>
              <div class="actions"><button class="iconbtn" onClick={() => checkStatus(p.id)}>상태 확인</button><button class="iconbtn" onClick={() => openEditor(p)}>수정</button><button class="iconbtn danger-text" onClick={() => remove(p)}>삭제</button></div></div>
            <Show when={p.checkedAt}><div class="checked-at">마지막 확인: {new Date(p.checkedAt!).toLocaleString("ko-KR")}</div></Show>
          </article>}</For>
        </Show>
      </div>
    </section>
    <aside class="notice"><strong>상태 표시 안내</strong> · 배포 URL에 브라우저에서 HTTP 요청을 보내 확인합니다. 대상 서버의 CORS 정책이나 네트워크 제한으로 응답을 읽을 수 없는 경우에는 오프라인으로 단정하지 않고 ‘확인 필요’로 표시합니다. 정확한 모니터링은 서버 측 헬스체크 연동을 권장합니다.</aside>
    <footer class="footer"><span>PORTFOLIO CONSOLE · SOLIDJS</span><span>프로젝트 데이터는 현재 브라우저의 localStorage에 저장됩니다.</span></footer>
    <Show when={modal()}><div class="overlay" onMouseDown={e => { if (e.target === e.currentTarget) setModal(false); }}>
      <section class="modal" role="dialog" aria-modal="true" aria-labelledby="dialogTitle">
        <div class="modal-head"><h2 id="dialogTitle">{editing() ? "프로젝트 수정" : "프로젝트 추가"}</h2><button type="button" class="close" onClick={() => setModal(false)} aria-label="닫기">×</button></div>
        <form onSubmit={saveProject}><div class="formgrid">
          <div class="field full"><label>프로젝트 이름 *</label><input required maxlength="80" value={form().name} onInput={e => setForm({ ...form(), name: e.currentTarget.value })} placeholder="예: 개인 포트폴리오"/></div>
          <div class="field full"><label>GitHub 저장소 URL *</label><input required type="url" value={form().repo} onInput={e => setForm({ ...form(), repo: e.currentTarget.value })} placeholder="https://github.com/username/repository"/></div>
          <div class="field full"><label>프로젝트 설명</label><textarea maxlength="600" value={form().description} onInput={e => setForm({ ...form(), description: e.currentTarget.value })} placeholder="프로젝트의 목적과 주요 기능을 설명해주세요."/></div>
          <div class="field"><label>배포 방식</label><input value={form().deploy} onInput={e => setForm({ ...form(), deploy: e.currentTarget.value })} placeholder="GitHub Pages, AWS ECS"/></div>
          <div class="field"><label>배포 URL</label><input type="url" value={form().liveUrl} onInput={e => setForm({ ...form(), liveUrl: e.currentTarget.value })} placeholder="https://example.com"/></div>
          <div class="field full"><label>기술 스택</label><input value={form().stack} onInput={e => setForm({ ...form(), stack: e.currentTarget.value })} placeholder="SolidJS, TypeScript, Vite"/></div>
          <div class="field full"><label>인프라 메모</label><input value={form().infra} onInput={e => setForm({ ...form(), infra: e.currentTarget.value })} placeholder="AWS ap-northeast-2 / Terraform 관리 예정"/></div>
        </div><div class="modal-actions"><button type="button" class="btn" onClick={() => setModal(false)}>취소</button><button type="submit" class="btn primary">저장하기</button></div></form>
      </section>
    </div></Show>
    <div class={"toast " + (toast() ? "show" : "")} role="status">{toast()}</div>
  </main>;
}
