Feature: Password recovery
  In order to get back into my account
  As a registered user who forgot the password
  I want to ask for a reset link and set a new password

  Scenario Outline: Asking for a link never reveals whether the account exists
    Given I open the login page
    When I follow the link "Forgot your password?"
    And I ask for a reset link for "<email>"
    Then I should see "If an account uses that email address, we have sent it a link to set a new password."

    Examples:
      | email              |
      | demo@sample.app    |
      | nobody@sample.app  |

  Scenario: An expired or used link offers a new one
    When I visit "/reset-password?token=not-a-real-token"
    Then I should see the alert "This link has expired"
    And the link "Request a new link" should lead to "/forgot-password"

  Scenario: A valid link sets a new password
    Given the backend answers "POST" "/password-reset-validations" with status 201
    And the reset link is accepted when the password is sent
    When I visit "/reset-password?token=a-valid-token"
    And I set the new password "new-secret-1" confirmed as "new-secret-2"
    Then I should see "The passwords do not match" next to the "confirmation" field
    When I set the new password "new-secret-1" confirmed as "new-secret-1"
    Then I should see "Password changed"
    And the link "Log in" should lead to "/login"

  Scenario: Too many requests shows a countdown and blocks the button
    Given the backend rate limits "POST" "/password-reset-requests" for 3 seconds
    When I visit "/forgot-password"
    And I ask for a reset link for "demo@sample.app"
    Then I should see the alert "Too many requests, please try again in"
    And the "Send reset link" button should be disabled
    And the "Send reset link" button should become enabled
