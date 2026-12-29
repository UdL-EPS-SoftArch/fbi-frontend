Feature: Delete my account
  In order to exercise my right to erasure
  As a logged-in user
  I want to delete my account and personal data

  Scenario: The dialog explains what happens and asks for the password
    Given I am logged in as a student
    When I visit "/me/security"
    And I open the account deletion dialog
    Then I should see the dialog "Delete your account?"
    And the dialog should mention "personal data"
    And the dialog should mention "kept as private tests"
    And the dialog should ask for the password

  Scenario: A wrong password is rejected
    Given I am logged in as a student
    When I visit "/me/security"
    And I open the account deletion dialog
    And I confirm the deletion with the password "not-my-password"
    Then I should see the alert "The password is incorrect"
    And I should be on "/me/security"

  Scenario: The last administrator cannot delete the account
    Given I am logged in as an administrator
    When I visit "/me/security"
    And I open the account deletion dialog
    And I confirm the deletion with the password "password"
    Then I should see the alert "The last administrator cannot delete their account"

  Scenario: A deleted account is logged out and the user is told
    Given I am logged in as a student
    And the backend accepts the account deletion
    When I visit "/me/security"
    And I open the account deletion dialog
    And I confirm the deletion with the password "password"
    Then I should be on "/"
    And I should see "Your account has been deleted"
    And the stored credentials should be cleared
