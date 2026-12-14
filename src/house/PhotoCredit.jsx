// Attribution for a Wikimedia Commons photo, as its license requires:
// author, license (linked) and a link to the original file.
const PhotoCredit = ({ credit }) => (
  <figcaption className="photo-credit">
    Photo:{" "}
    <a href={credit.source} target="_blank" rel="noopener noreferrer">
      {credit.author}
    </a>
    ,{" "}
    {credit.licenseUrl ? (
      <a href={credit.licenseUrl} target="_blank" rel="noopener noreferrer license">
        {credit.license}
      </a>
    ) : (
      credit.license
    )}
    , via Wikimedia Commons (resized)
  </figcaption>
);

export default PhotoCredit;
