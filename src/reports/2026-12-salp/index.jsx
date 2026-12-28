const url = '/salp-investment-framework.html';

export default function SalpGuide() {
  return (
    <section>
      <p><a href={url} target="_blank" rel="noopener noreferrer">在新窗口阅读导读 ↗</a></p>
      <iframe title="SALP 投资框架与仓位压力试算" src={url}
        style={{ width: '100%', height: '82dvh', border: 0, borderRadius: '12px' }} />
    </section>
  );
}
