import { Routes } from '@angular/router';
import { DashboardPageComponent } from './pages/dashboard-page/dashboard-page.component';
import { NotesPageComponent } from './pages/notes-page/notes-page.component';
import { MailboxPageComponent } from './pages/mailbox-page/mailbox-page.component';
import { FileManagerPageComponent } from './pages/file-manager-page/file-manager-page.component';
import { ContactsPageComponent } from './pages/contacts-page/contacts-page.component';
import { TestPageComponent } from './pages/test-page/test-page.component';
import { AuthBasicComponent } from './pages/auth-basic/auth-basic.component';
import { AuthHalfComponent } from './pages/auth-half/auth-half.component';
import { AuthSakaiComponent } from './pages/auth-sakai/auth-sakai.component';
import { TestTableComponent } from './pages/test-table/test-table.component';
import { RegisterSplitPageComponent } from './pages/register-split-page/register-split-page.component';
import { OdataPageComponent } from './pages/odata-page/odata-page.component';
import { FormPageComponent } from './pages/form-page/form-page.component';
import { PostEditPage } from './pages/post-edit-page/post-edit-page.component';
import { ConversationPage } from './pages/conversation-page/conversation-page.component';
import { MCAxisLayoutComponent } from '../../../mckit/layout-axis/src/public-api';
import { ProductEditPageComponent } from './pages/product-edit-page/product-edit-page.component';
import { FormWizardPageComponent } from './pages/form-wizard-page/form-wizard-page.component';
import { AxisPageComponent } from './pages/axis-page/axis-page.component';
import { OdataGridPageComponent } from './pages/odata-grid-page/odata-grid-page.component';

export const routes: Routes = [
  {
    path: '',
    component: MCAxisLayoutComponent,
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        component: DashboardPageComponent,
        title: 'Dashboard',
      },
      {
        path: 'notes',
        component: NotesPageComponent,
        title: 'Notes',
      },
      {
        path: 'mailbox',
        component: MailboxPageComponent,
        title: 'Mailbox',
      },
      {
        path: 'file-manager',
        component: FileManagerPageComponent,
        title: 'File Manager',
      },
      {
        path: 'contacts',
        component: ContactsPageComponent,
        title: 'Contacts',
      },
      {
        path: 'test',
        component: TestPageComponent,
        title: 'Test page',
      },
      {
        path: 'table',
        component: TestTableComponent,
        title: 'Test Table',
      },
      {
        path: 'odata',
        component: OdataPageComponent,
        title: 'Odata Table',
      },
      {
        path: 'odata-grid',
        component: OdataGridPageComponent,
        title: 'Odata Grid',
      },
      {
        path: 'form',
        component: FormPageComponent,
        title: 'Form Table',
      },
      {
        path: 'wizard',
        component: FormWizardPageComponent,
        title: 'Form Wizard',
      },
      {
        path: 'post',
        component: PostEditPage,
        title: 'Post Edit',
      },
      {
        path: 'product',
        component: ProductEditPageComponent,
        title: 'Product Edit',
      },
      {
        path: 'conversation',
        component: ConversationPage,
        title: 'Conversation',
      },
      {
        path: 'axis-page',
        component: AxisPageComponent,
        title: 'Axis Page',
      },
    ],
  },
  { path: 'login', component: AuthBasicComponent },
  { path: 'login-half', component: AuthHalfComponent },
  { path: 'login-sakai', component: AuthSakaiComponent },
  { path: 'register-split', component: RegisterSplitPageComponent },
];
