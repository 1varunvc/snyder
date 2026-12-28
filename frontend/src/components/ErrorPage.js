// components/ErrorPage.js
import { Component } from 'react';
import { deleteAllSaved } from '../storage';

/**
 * Replaces the app after an error that it cannot recover from. Something that was saved can be the cause, and then
 * loading the page again is not enough.
 */
export default class ErrorPage extends Component {
  constructor(props) {
    super(props);
    this.state = { hasFailed: false };
  }

  static getDerivedStateFromError() {
    return { hasFailed: true };
  }

  render() {
    if (!this.state.hasFailed) return this.props.children;

    const startOver = () => {
      const isSure = window.confirm(
        'Delete the favorites, the playlists, and everything else that Snyder saved in this browser?'
      );
      if (!isSure) return;
      deleteAllSaved();
      window.location.assign('/');
    };

    return (
      <main className="errorPage">
        <h1 className="pageTitle">Something Went Wrong</h1>
        <p className="notice">
          Loading the page again usually helps. If it does not, a saved list may
          be broken, and deleting everything starts over.
        </p>
        <div className="listActions">
          <button
            type="button"
            className="button primary"
            onClick={() => window.location.assign('/')}
          >
            Load the page again
          </button>
          <button type="button" className="quietButton" onClick={startOver}>
            Delete everything
          </button>
        </div>
      </main>
    );
  }
}
