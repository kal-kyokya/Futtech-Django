const PageLoading = () => (
    <div className='page-loading'>
        <div className='page-loading__status' role='status'>
            <span className='page-loading__spinner' aria-hidden='true' />
            <span>Loading page…</span>
        </div>
    </div>
);

export default PageLoading;
