// components/StorageNotice.js
import { useLibrary } from '../context/LibraryContext';

export default function StorageNotice() {
  const { isSaved } = useLibrary();

  return (
    <p className="notice" role="status">
      {!isSaved &&
        'This browser does not let Snyder save anything, or its storage is full. Changes to the lists are lost when the page is closed.'}
    </p>
  );
}
