const colors = ["#6b4f3f", "#2f80ed", "#7b61ff", "#2e9d55"];
const tableBody = document.getElementById("powerTableBody");
const messageBox = document.getElementById("message");

function formatNumber(value, digits = 2) {
  if (!Number.isFinite(value)) return "0";
  return value.toLocaleString("ko-KR", { maximumFractionDigits: digits });
}

function renderInputTable() {
  tableBody.innerHTML = "";
  defaultPowerData.forEach((item, index) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${item.name}</td>
      <td><input class="share" type="number" min="0" max="100" step="0.1" value="${item.share}"></td>
      <td><input class="customShare" type="number" min="0" max="100" step="0.1" value="${item.share}"></td>
      <td><input class="emissionFactor" type="number" min="0" step="0.1" value="${item.emissionFactor}"></td>
      <td><input class="cost" type="number" min="0" step="0.1" value="${item.cost}"></td>
      <td><input class="min" type="number" min="0" max="100" step="0.1" value="${item.min}"></td>
      <td><input class="max" type="number" min="0" max="100" step="0.1" value="${item.max}"></td>
      <td><input class="source-input sourceName" type="text" value="${item.sourceName}"><input class="source-input sourceUrl" type="text" value="${item.sourceUrl}" aria-label="${item.name} 자료 주소"><div>${item.note}</div></td>`;
    row.dataset.index = index;
    tableBody.appendChild(row);
  });
}

function readInputs() {
  const rows = [...tableBody.querySelectorAll("tr")];
  return {
    totalEnergy: Number(document.getElementById("totalEnergy").value),
    targetReduction: Number(document.getElementById("targetReduction").value),
    searchStep: Number(document.getElementById("searchStep").value),
    sources: rows.map(row => ({
      name: defaultPowerData[Number(row.dataset.index)].name,
      share: Number(row.querySelector(".share").value),
      customShare: Number(row.querySelector(".customShare").value),
      emissionFactor: Number(row.querySelector(".emissionFactor").value),
      cost: Number(row.querySelector(".cost").value),
      min: Number(row.querySelector(".min").value),
      max: Number(row.querySelector(".max").value),
      sourceName: row.querySelector(".sourceName").value,
      sourceUrl: row.querySelector(".sourceUrl").value
    }))
  };
}

function validateInputs(inputs, customNeeded) {
  if (!Number.isFinite(inputs.totalEnergy) || inputs.totalEnergy <= 0) return "전체 발전량은 0보다 커야 합니다.";
  if (!Number.isFinite(inputs.targetReduction) || inputs.targetReduction < 0 || inputs.targetReduction > 100) return "목표 감축률은 0에서 100 사이여야 합니다.";
  if (![1, 2, 5, 10].includes(inputs.searchStep)) return "탐색 간격은 1, 2, 5, 10 중에서 선택해 주세요.";
  for (const item of inputs.sources) {
    const values = [item.share, item.customShare, item.emissionFactor, item.cost, item.min, item.max];
    if (values.some(value => !Number.isFinite(value))) return "빈칸이나 숫자가 아닌 값이 있습니다.";
    if ([item.share, item.customShare, item.min, item.max].some(value => value < 0 || value > 100)) return "발전 비율은 0에서 100 사이여야 합니다.";
    if (item.emissionFactor < 0 || item.cost < 0) return "탄소배출계수와 발전비용은 0 이상이어야 합니다.";
    if (item.min > item.max) return "최소 비율이 최대 비율보다 큰 발전원이 있습니다.";
  }
  const shareSum = inputs.sources.reduce((sum, item) => sum + item.share, 0);
  if (Math.abs(shareSum - 100) > 0.001) return "발전 비율의 합계가 100퍼센트가 되도록 수정해 주세요.";
  if (customNeeded) {
    const customSum = inputs.sources.reduce((sum, item) => sum + item.customShare, 0);
    if (Math.abs(customSum - 100) > 0.001) return "사용자 설정 비율의 합계가 100퍼센트가 되도록 수정해 주세요.";
  }
  return "";
}

function calculateMix(items, shares, totalEnergy) {
  const details = items.map((item, index) => {
    const energy = totalEnergy * shares[index] / 100;
    const emission = energy * item.emissionFactor;
    const cost = energy * item.cost;
    return { name: item.name, share: shares[index], energy, emission, cost };
  });
  const totalEmission = details.reduce((sum, item) => sum + item.emission, 0);
  const totalCost = details.reduce((sum, item) => sum + item.cost, 0);
  return { details, totalEmission, totalEmissionKg: totalEmission / 1000, totalCost, averageCost: totalCost / totalEnergy };
}

function calculateBaseline(inputs) { return calculateMix(inputs.sources, inputs.sources.map(item => item.share), inputs.totalEnergy); }
function calculateCustomMix(inputs) { return calculateMix(inputs.sources, inputs.sources.map(item => item.customShare), inputs.totalEnergy); }
function getReduction(base, target) { return base.totalEmission === 0 ? 0 : (base.totalEmission - target.totalEmission) / base.totalEmission * 100; }

function findOptimalMix(inputs, baseline) {
  let best = null, checked = 0, passed = 0;
  const step = inputs.searchStep;
  for (let coal = 0; coal <= 100; coal += step) {
    for (let lng = 0; lng <= 100 - coal; lng += step) {
      for (let nuclear = 0; nuclear <= 100 - coal - lng; nuclear += step) {
        const renewable = 100 - coal - lng - nuclear;
        const shares = [coal, lng, nuclear, renewable];
        checked++;
        const inRange = shares.every((share, index) => share >= inputs.sources[index].min && share <= inputs.sources[index].max);
        if (!inRange) continue;
        const mix = calculateMix(inputs.sources, shares, inputs.totalEnergy);
        const reduction = getReduction(baseline, mix);
        if (reduction + 0.0001 < inputs.targetReduction) continue;
        passed++;
        if (!best || mix.averageCost < best.mix.averageCost) best = { shares, mix, reduction };
      }
    }
  }
  return { best, checked, passed };
}

function renderResultBox(id, mix, baseline) {
  const reductionText = baseline ? `<p class="result-line">탄소 감축률: <span class="big-number">${formatNumber(getReduction(baseline, mix))}%</span></p>` : "";
  document.getElementById(id).innerHTML = `<p class="result-line">총 탄소배출량: <span class="big-number">${formatNumber(mix.totalEmissionKg)} kgCO2eq</span></p><p class="result-line">총 발전비용: ${formatNumber(mix.totalCost, 0)} 원</p><p class="result-line">평균 발전비용: <span class="big-number">${formatNumber(mix.averageCost)} 원/kWh</span></p>${reductionText}`;
}

function renderResults(baseline, custom, optimal) {
  renderResultBox("baselineResult", baseline);
  renderResultBox("customResult", custom, baseline);
  const premium = custom.averageCost - baseline.averageCost;
  document.getElementById("customResult").innerHTML += `<p class="result-line">그린 프리미엄: <span class="big-number">${formatNumber(premium)} 원/kWh</span></p>`;
  const box = document.getElementById("optimalResult");
  if (!optimal) return;
  if (!optimal.best) {
    box.innerHTML = `<p>현재 설정한 발전원별 최소값과 최대값으로는 목표 감축률을 만족하는 조합을 찾을 수 없습니다.</p><p>검토한 전체 조합 수: ${formatNumber(optimal.checked, 0)}</p><p>조건을 만족한 조합 수: ${formatNumber(optimal.passed, 0)}</p>`;
    return;
  }
  const best = optimal.best;
  box.innerHTML = best.mix.details.map(item => `<p class="result-line">${item.name} 비율: ${formatNumber(item.share)}%</p>`).join("") + `<p class="result-line">총 탄소배출량: <span class="big-number">${formatNumber(best.mix.totalEmissionKg)} kgCO2eq</span></p><p class="result-line">기준 대비 탄소 감축률: <span class="big-number">${formatNumber(best.reduction)}%</span></p><p class="result-line">평균 발전비용: <span class="big-number">${formatNumber(best.mix.averageCost)} 원/kWh</span></p><p class="result-line">그린 프리미엄: ${formatNumber(best.mix.averageCost - baseline.averageCost)} 원/kWh</p><p class="result-line">검토한 전체 조합 수: ${formatNumber(optimal.checked, 0)}</p><p class="result-line">조건을 만족한 조합 수: ${formatNumber(optimal.passed, 0)}</p>`;
}

function makeBar(label, value, max, customClass) {
  const width = max <= 0 ? 0 : value / max * 100;
  return `<div class="bar-row"><div class="bar-label"><span>${label}</span><strong>${formatNumber(value)}</strong></div><div class="bar-track"><div class="bar-fill ${customClass || ""}" style="width:${width}%"></div></div></div>`;
}

function renderCharts(baseline, custom, optimal) {
  const maxEmission = Math.max(baseline.totalEmissionKg, custom.totalEmissionKg);
  document.getElementById("emissionChart").innerHTML = makeBar("기준 조합 kgCO2eq", baseline.totalEmissionKg, maxEmission) + makeBar("사용자 조합 kgCO2eq", custom.totalEmissionKg, maxEmission, "custom");
  const maxCost = Math.max(baseline.averageCost, custom.averageCost);
  document.getElementById("costChart").innerHTML = makeBar("기준 평균 원/kWh", baseline.averageCost, maxCost) + makeBar("사용자 평균 원/kWh", custom.averageCost, maxCost, "custom");
  const pie = document.getElementById("mixPie");
  const legend = document.getElementById("mixLegend");
  if (!optimal || !optimal.best) { pie.style.background = "#e7eef0"; legend.innerHTML = "최적 조합을 찾으면 표시됩니다."; return; }
  let start = 0;
  const parts = optimal.best.shares.map((share, index) => {
    const end = start + share * 3.6;
    const text = `${colors[index]} ${start}deg ${end}deg`;
    start = end;
    return text;
  });
  pie.style.background = `conic-gradient(${parts.join(",")})`;
  legend.innerHTML = optimal.best.mix.details.map((item, index) => `<div class="legend-item"><span class="color-box" style="background:${colors[index]}"></span>${item.name}: ${formatNumber(item.share)}%</div>`).join("");
}

function calculateOnly() {
  messageBox.textContent = "";
  const inputs = readInputs();
  const error = validateInputs(inputs, true);
  if (error) { messageBox.textContent = error; return; }
  const baseline = calculateBaseline(inputs);
  const custom = calculateCustomMix(inputs);
  renderResults(baseline, custom, null);
  renderCharts(baseline, custom, null);
}

function calculateWithOptimal() {
  messageBox.textContent = "";
  const inputs = readInputs();
  const error = validateInputs(inputs, true);
  if (error) { messageBox.textContent = error; return; }
  const baseline = calculateBaseline(inputs);
  const custom = calculateCustomMix(inputs);
  const optimal = findOptimalMix(inputs, baseline);
  renderResults(baseline, custom, optimal);
  renderCharts(baseline, custom, optimal);
}

function resetInputs() {
  document.getElementById("totalEnergy").value = 100000;
  document.getElementById("targetReduction").value = 20;
  document.getElementById("searchStep").value = 5;
  renderInputTable();
  document.getElementById("baselineResult").innerHTML = "";
  document.getElementById("customResult").innerHTML = "";
  document.getElementById("optimalResult").innerHTML = "";
  document.getElementById("emissionChart").innerHTML = "";
  document.getElementById("costChart").innerHTML = "";
  document.getElementById("mixLegend").innerHTML = "";
  document.getElementById("mixPie").style.background = "#e7eef0";
  messageBox.textContent = "";
}

renderInputTable();
document.getElementById("calculateButton").addEventListener("click", calculateOnly);
document.getElementById("optimalButton").addEventListener("click", calculateWithOptimal);
document.getElementById("resetButton").addEventListener("click", resetInputs);
calculateWithOptimal();
