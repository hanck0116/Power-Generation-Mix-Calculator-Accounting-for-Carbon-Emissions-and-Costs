const defaultPowerData = [
  {
    name: "석탄",
    share: 32,
    emissionFactor: 820,
    cost: 115,
    min: 0,
    max: 60,
    sourceName: "전력거래소 전력통계정보시스템, 온실가스종합정보센터",
    sourceUrl: "https://epsis.kpx.or.kr/ , https://www.gir.go.kr/home/main.do",
    note: "석탄 발전의 예시 배출계수와 비용입니다."
  },
  {
    name: "LNG",
    share: 28,
    emissionFactor: 450,
    cost: 145,
    min: 0,
    max: 60,
    sourceName: "전력거래소 전력통계정보시스템, 에너지경제연구원 국가에너지통계종합정보시스템",
    sourceUrl: "https://epsis.kpx.or.kr/ , https://kesis.keei.re.kr/",
    note: "LNG 발전의 예시 배출계수와 비용입니다."
  },
  {
    name: "원자력",
    share: 25,
    emissionFactor: 12,
    cost: 70,
    min: 0,
    max: 50,
    sourceName: "전력거래소 전력통계정보시스템",
    sourceUrl: "https://epsis.kpx.or.kr/",
    note: "원자력 발전의 예시 배출계수와 비용입니다."
  },
  {
    name: "재생에너지",
    share: 15,
    emissionFactor: 45,
    cost: 130,
    min: 0,
    max: 70,
    sourceName: "전력거래소 전력통계정보시스템, 에너지경제연구원 국가에너지통계종합정보시스템",
    sourceUrl: "https://epsis.kpx.or.kr/ , https://kesis.keei.re.kr/",
    note: "태양광과 풍력을 합친 단순 예시값입니다."
  }
];
