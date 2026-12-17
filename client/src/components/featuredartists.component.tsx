interface FeaturedArtistsProp {
  artists: string[];
}

const FeaturedArtists = ({ artists }: FeaturedArtistsProp) => {
  if (!artists.length) {
    return (
      <p className="border-t border-white/20 py-5 text-sm text-white/40">
        Artist lineup coming soon.
      </p>
    );
  }

  return (
    <div
      className="
        grid w-full
        grid-cols-1
        gap-x-6
        sm:grid-cols-2
        lg:grid-cols-3
      "
    >
      {artists.map((artist, index) => (
        <div
          key={`${artist}-${index}`}
          className="
            min-w-0
            border-b border-white/30
            py-4
          "
        >
          <span
            className="
              block
              text-sm
              font-normal
              tracking-tight
              text-white
              uppercase
            "
          >
            {artist}
          </span>
        </div>
      ))}
    </div>
  );
};

export default FeaturedArtists;
