Feature: Change my password
  In order to keep my account secure
  As a logged-in user
  I want to change my password from my account settings

  Scenario: A visitor is sent to the login page
    When I visit "/me/security"
    Then I should be on "/login?returnTo=%2Fme%2Fsecurity"

  @restores-password
  Scenario: A valid change keeps me logged in with the new credentials
    Given I am logged in as a student
    When I visit "/me/security"
    And I change my password from "password" to "new-secret-1"
    Then I should see "Password updated"
    And the password "new-secret-1" should work for "demo"
    When I visit "/me/history"
    Then I should be on "/me/history"

  Scenario: A wrong current password is reported
    Given I am logged in as a student
    When I visit "/me/security"
    And I change my password from "not-my-password" to "new-secret-1"
    Then I should see "Current password is incorrect" next to the "currentPassword" field

  Scenario: The same password is rejected without asking the server
    Given I am logged in as a student
    And I watch the password change requests
    When I visit "/me/security"
    And I change my password from "password" to "password"
    Then I should see "The new password must be different from the current one" next to the "newPassword" field
    And no password change request was sent
