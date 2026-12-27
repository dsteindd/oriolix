import {CssBaseline, ThemeProvider} from '@mui/material';
import {lazy, Suspense} from 'react';
import {Navigate, Route, Routes} from 'react-router';
import {ErrorToastProvider} from './components/error-toast';
import {Layout} from './components/layout/layout';
import {Loading} from './components/query-result';
import {ProtectedRoute} from './components/protected-route';
import {FileOverview} from './screens/files/file-overview';
import {AddLabelSet} from './screens/label-sets/add-label-set';
import {LabelSetOverview} from './screens/label-sets/label-set-overview';
import {AddNetwork, EditNetwork} from './screens/networks/network-screens';
import {NetworkOverview} from './screens/networks/network-overview';
import {ProjectOverview} from './screens/projects/project-overview';
import {AddProject, EditProject} from './screens/projects/project-screens';
import {StatusOverview} from './screens/status/status-overview';
import {UserOverview} from './screens/users/user-overview';
import {features} from './settings';
import {theme} from './theme';

// These bring large dependencies that the other pages do not need.
const AddFile = lazy(() => import('./screens/files/add-file'));
const AnnotationScreen = lazy(() => import('./screens/annotation/annotation-screen'));
const Licenses = lazy(() => import('./screens/licenses/licenses'));

export function App() {
    return (
        <ThemeProvider noSsr theme={theme} defaultMode="system">
            <CssBaseline enableColorScheme/>
            <ErrorToastProvider>
                <Layout>
                    <Suspense fallback={<Loading/>}>
                        <Routes>
                            <Route element={<ProtectedRoute/>}>
                                <Route path="/" element={<Navigate to="/projects" replace/>}/>
                                <Route path="/projects" element={<ProjectOverview/>}/>
                                <Route path="/add-project" element={<AddProject/>}/>
                                <Route path="/projects/:projectId/edit" element={<EditProject/>}/>
                                <Route path="/projects/:projectId/files" element={<FileOverview/>}/>
                                <Route path="/projects/:projectId/add-file" element={<AddFile/>}/>
                                <Route path="/projects/:projectId/files/:fileId" element={<AnnotationScreen/>}/>
                                <Route path="/label-sets" element={<LabelSetOverview/>}/>
                                <Route path="/add-label-set" element={<AddLabelSet/>}/>
                                {features.classification && (
                                    <>
                                        <Route path="/networks" element={<NetworkOverview/>}/>
                                        <Route path="/networks/add" element={<AddNetwork/>}/>
                                        <Route path="/networks/:networkId/edit" element={<EditNetwork/>}/>
                                    </>
                                )}
                            </Route>
                            <Route element={<ProtectedRoute adminOnly/>}>
                                <Route path="/users" element={<UserOverview/>}/>
                                <Route path="/status" element={<StatusOverview/>}/>
                            </Route>
                            <Route path="/licenses" element={<Licenses/>}/>
                            <Route path="*" element={<p>This page does not exist.</p>}/>
                        </Routes>
                    </Suspense>
                </Layout>
            </ErrorToastProvider>
        </ThemeProvider>
    );
}
