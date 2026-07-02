function toEmbed(url) {
  const m = url.match(/(?:youtu\.be\/|v=)([\w-]{11})/)
  return m ? `https://www.youtube.com/embed/${m[1]}` : null
}

export default function VideoLink({ url, name }) {
  if (!url) return <p className="video-soon">Video próximamente</p>
  const embed = toEmbed(url)
  return (
    <details className="video">
      <summary>Ver técnica</summary>
      {embed && (
        <iframe
          title={`Demo ${name}`}
          src={embed}
          height="200"
          allowFullScreen
          loading="lazy"
        />
      )}
      <a href={url} target="_blank" rel="noreferrer">Abrir en YouTube</a>
    </details>
  )
}
